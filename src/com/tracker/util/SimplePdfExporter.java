package com.tracker.util;

import com.tracker.model.Transaction;
import com.tracker.model.User;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Pure Java PDF 1.4 binary generator (zero third-party PDF libraries).
 */
public class SimplePdfExporter {

    public static byte[] generateTransactionsPdf(User user, List<Transaction> transactions, String title) {
        BigDecimal totalIncome = BigDecimal.ZERO;
        BigDecimal totalExpenses = BigDecimal.ZERO;
        for (Transaction t : transactions) {
            if ("INCOME".equalsIgnoreCase(t.getType())) {
                totalIncome = totalIncome.add(t.getAmount());
            } else {
                totalExpenses = totalExpenses.add(t.getAmount());
            }
        }
        BigDecimal balance = totalIncome.subtract(totalExpenses);

        List<List<String>> pagesLines = new ArrayList<>();
        List<String> currentLines = new ArrayList<>();

        currentLines.add("HEADING:CopperFlow - Smart Expense Tracker Report");
        currentLines.add("SUB:" + sanitize(title) + " | User: " + sanitize(user.getUsername()));
        currentLines.add("BLANK");
        currentLines.add("BOLD:Summary Totals");
        currentLines.add(String.format("NORMAL:Total Income:   $%s", totalIncome.toPlainString()));
        currentLines.add(String.format("NORMAL:Total Expenses: $%s", totalExpenses.toPlainString()));
        currentLines.add(String.format("NORMAL:Net Balance:    $%s", balance.toPlainString()));
        currentLines.add("LINE");
        currentLines.add("BOLD:Date         Type      Category        Description                  Amount");
        currentLines.add("LINE");

        int rowsPerFirstPage = 32;
        int rowsPerNextPage = 42;
        int countOnPage = 0;
        boolean firstPage = true;

        for (Transaction t : transactions) {
            if ((firstPage && countOnPage >= rowsPerFirstPage) || (!firstPage && countOnPage >= rowsPerNextPage)) {
                pagesLines.add(currentLines);
                currentLines = new ArrayList<>();
                currentLines.add("BOLD:Date         Type      Category        Description                  Amount");
                currentLines.add("LINE");
                countOnPage = 0;
                firstPage = false;
            }
            String dateStr = padRight(t.getDate() != null ? t.getDate().toString() : "", 12);
            String typeStr = padRight(t.getType() != null ? t.getType() : "", 9);
            String catStr = padRight(truncate(sanitize(t.getCategory()), 14), 15);
            String descStr = padRight(truncate(sanitize(t.getDescription()), 27), 28);
            String amtPrefix = "EXPENSE".equalsIgnoreCase(t.getType()) ? "-$" : "+$";
            String amtStr = amtPrefix + (t.getAmount() != null ? t.getAmount().toPlainString() : "0.00");

            currentLines.add("MONO:" + dateStr + " " + typeStr + " " + catStr + " " + descStr + " " + amtStr);
            countOnPage++;
        }

        if (transactions.isEmpty()) {
            currentLines.add("NORMAL:No transactions found for the selected criteria.");
        }
        pagesLines.add(currentLines);

        return buildPdfBytes(pagesLines);
    }

    private static byte[] buildPdfBytes(List<List<String>> pagesLines) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();

        writeAscii(out, "%PDF-1.4\n");

        // Object 1: Catalog
        offsets.add(out.size());
        writeAscii(out, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        int pageCount = pagesLines.size();
        // Object 2: Pages
        offsets.add(out.size());
        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pageCount; i++) {
            int pageObjId = 5 + i * 2;
            kids.append(pageObjId).append(" 0 R ");
        }
        writeAscii(out, "2 0 obj\n<< /Type /Pages /Kids [ " + kids + "] /Count " + pageCount + " >>\nendobj\n");

        // Object 3: Helvetica Font
        offsets.add(out.size());
        writeAscii(out, "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

        // Object 4: Courier Font (for aligned table rows)
        offsets.add(out.size());
        writeAscii(out, "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n");

        // Page + Content stream pairs starting at obj 5
        for (int i = 0; i < pageCount; i++) {
            int pageObjId = 5 + i * 2;
            int contentObjId = pageObjId + 1;

            offsets.add(out.size());
            writeAscii(out, pageObjId + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
                    + "/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + contentObjId + " 0 R >>\nendobj\n");

            String contentStream = renderPageStream(pagesLines.get(i));
            byte[] streamBytes = contentStream.getBytes(StandardCharsets.ISO_8859_1);

            offsets.add(out.size());
            writeAscii(out, contentObjId + " 0 obj\n<< /Length " + streamBytes.length + " >>\nstream\n");
            out.write(streamBytes, 0, streamBytes.length);
            writeAscii(out, "\nendstream\nendobj\n");
        }

        int xrefOffset = out.size();
        int totalObjects = offsets.size() + 1;
        writeAscii(out, "xref\n0 " + totalObjects + "\n");
        writeAscii(out, "0000000000 65535 f \n");
        for (int offset : offsets) {
            writeAscii(out, String.format("%010d 00000 n \n", offset));
        }

        writeAscii(out, "trailer\n<< /Size " + totalObjects + " /Root 1 0 R >>\n");
        writeAscii(out, "startxref\n" + xrefOffset + "\n%%EOF\n");

        return out.toByteArray();
    }

    private static String renderPageStream(List<String> lines) {
        StringBuilder sb = new StringBuilder();
        int y = 748;
        for (String line : lines) {
            if ("BLANK".equals(line)) {
                y -= 10;
                continue;
            }
            if ("LINE".equals(line)) {
                sb.append("0.6 w 40 ").append(y + 4).append(" m 572 ").append(y + 4).append(" l S\n");
                y -= 14;
                continue;
            }
            if (line.startsWith("HEADING:")) {
                String txt = escapePdfText(line.substring(8));
                sb.append("BT /F1 16 Tf 40 ").append(y).append(" Td (").append(txt).append(") Tj ET\n");
                y -= 20;
            } else if (line.startsWith("SUB:")) {
                String txt = escapePdfText(line.substring(4));
                sb.append("BT /F1 10 Tf 40 ").append(y).append(" Td (").append(txt).append(") Tj ET\n");
                y -= 16;
            } else if (line.startsWith("BOLD:")) {
                String txt = escapePdfText(line.substring(5));
                sb.append("BT /F2 9 Tf 40 ").append(y).append(" Td (").append(txt).append(") Tj ET\n");
                y -= 14;
            } else if (line.startsWith("MONO:")) {
                String txt = escapePdfText(line.substring(5));
                sb.append("BT /F2 8.5 Tf 40 ").append(y).append(" Td (").append(txt).append(") Tj ET\n");
                y -= 14;
            } else if (line.startsWith("NORMAL:")) {
                String txt = escapePdfText(line.substring(7));
                sb.append("BT /F1 10 Tf 40 ").append(y).append(" Td (").append(txt).append(") Tj ET\n");
                y -= 14;
            }
        }
        return sb.toString();
    }

    private static void writeAscii(ByteArrayOutputStream out, String s) {
        byte[] b = s.getBytes(StandardCharsets.ISO_8859_1);
        out.write(b, 0, b.length);
    }

    private static String escapePdfText(String s) {
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }

    private static String sanitize(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray()) {
            if (c >= 32 && c <= 126) {
                sb.append(c);
            } else {
                sb.append(' ');
            }
        }
        return sb.toString().trim();
    }

    private static String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max - 2) + "..";
    }

    private static String padRight(String s, int len) {
        if (s.length() >= len) return s;
        return s + " ".repeat(len - s.length());
    }
}
