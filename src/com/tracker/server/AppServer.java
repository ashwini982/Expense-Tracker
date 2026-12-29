package com.tracker.server;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import com.tracker.config.DatabaseConfig;
import com.tracker.config.DataSeeder;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.concurrent.Executors;

/**
 * Pure Java Web Application Server (JDK HttpServer + JDBC + MySQL + HTML/CSS/JS).
 */
public class AppServer {

    private static final int PORT = Integer.parseInt(System.getenv().getOrDefault("APP_PORT", "8080"));

    public static void main(String[] args) throws Exception {
        System.out.println("============================================================");
        System.out.println("  CopperFlow - Pure Java + JDBC + MySQL Web Application");
        System.out.println("============================================================");

        System.out.println("[1/3] Connecting to MySQL & verifying schema via JDBC...");
        DatabaseConfig.initializeDatabase();
        System.out.println("      MySQL JDBC connection verified (database: expense_tracker).");
        DataSeeder.seedDemoDataIfNeeded();

        Path webRoot = resolveWebRoot();
        System.out.println("[2/3] Static web root: " + webRoot.toAbsolutePath());

        int port = PORT;
        HttpServer server = null;
        for (int candidate = PORT; candidate <= PORT + 10; candidate++) {
            try {
                server = HttpServer.create(new InetSocketAddress(candidate), 0);
                port = candidate;
                break;
            } catch (java.net.BindException be) {
                System.out.println("      Port " + candidate + " is busy, trying " + (candidate + 1) + "...");
            }
        }
        if (server == null) {
            throw new IOException("No free port available between " + PORT + " and " + (PORT + 10));
        }

        server.createContext("/api/", new ApiRouter());
        server.createContext("/", new StaticFileHandler(webRoot));
        server.setExecutor(Executors.newFixedThreadPool(16));
        server.start();

        System.out.println("[3/3] CopperFlow Web App started successfully!");
        System.out.println("      Open your browser at: http://localhost:" + port);
        System.out.println("============================================================");
    }

    private static Path resolveWebRoot() {
        Path reactDist = Paths.get("frontend", "dist");
        if (Files.exists(reactDist.resolve("index.html"))) {
            return reactDist.toAbsolutePath().normalize();
        }
        Path parentReactDist = Paths.get("..", "frontend", "dist");
        if (Files.exists(parentReactDist.resolve("index.html"))) {
            return parentReactDist.toAbsolutePath().normalize();
        }
        Path direct = Paths.get("web");
        if (Files.isDirectory(direct)) return direct.toAbsolutePath().normalize();
        Path parent = Paths.get("..", "web");
        if (Files.isDirectory(parent)) return parent.toAbsolutePath().normalize();
        return direct.toAbsolutePath().normalize();
    }

    private static class StaticFileHandler implements HttpHandler {
        private final Path webRoot;

        StaticFileHandler(Path webRoot) {
            this.webRoot = webRoot;
        }

        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String reqPath = exchange.getRequestURI().getPath();
            if (reqPath == null || "/".equals(reqPath) || reqPath.isEmpty()) {
                reqPath = "/index.html";
            }

            Path resolved = webRoot.resolve(reqPath.substring(1)).normalize();
            if (!resolved.startsWith(webRoot) || !Files.exists(resolved) || Files.isDirectory(resolved)) {
                // Fallback to index.html for SPA routes
                resolved = webRoot.resolve("index.html");
            }

            if (!Files.exists(resolved)) {
                byte[] msg = "404 - Web root files not found".getBytes();
                exchange.sendResponseHeaders(404, msg.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(msg);
                }
                return;
            }

            byte[] content = Files.readAllBytes(resolved);
            exchange.getResponseHeaders().set("Content-Type", detectContentType(resolved.toString()));
            exchange.getResponseHeaders().set("Cache-Control", "no-cache");
            exchange.sendResponseHeaders(200, content.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(content);
            }
        }

        private String detectContentType(String filename) {
            String lower = filename.toLowerCase();
            if (lower.endsWith(".html")) return "text/html; charset=utf-8";
            if (lower.endsWith(".css")) return "text/css; charset=utf-8";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript; charset=utf-8";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".ico")) return "image/x-icon";
            if (lower.endsWith(".woff2")) return "font/woff2";
            if (lower.endsWith(".woff")) return "font/woff";
            if (lower.endsWith(".json")) return "application/json; charset=utf-8";
            return "application/octet-stream";
        }
    }
}
