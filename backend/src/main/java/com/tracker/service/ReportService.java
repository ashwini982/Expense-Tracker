package com.tracker.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.tracker.model.Transaction;
import com.tracker.model.User;
import org.springframework.stereotype.Service;

import java.awt.*;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.List;

@Service
public class ReportService {

    public ByteArrayInputStream generatePdfReport(User user, List<Transaction> transactions, String reportTitle) {
        Document document = new Document();
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            // Font Styles
            Font titleFont = new Font(Font.HELVETICA, 18, Font.BOLD, new Color(30, 41, 59));
            Font subtitleFont = new Font(Font.HELVETICA, 12, Font.ITALIC, new Color(100, 116, 139));
            Font textFont = new Font(Font.HELVETICA, 10, Font.NORMAL, Color.DARK_GRAY);
            Font headerFont = new Font(Font.HELVETICA, 10, Font.BOLD, Color.WHITE);

            // Title
            Paragraph title = new Paragraph("Smart Expense Tracker Report", titleFont);
            title.setAlignment(Paragraph.ALIGN_CENTER);
            document.add(title);

            // Subtitle
            Paragraph subtitle = new Paragraph(reportTitle + " - Generated for " + user.getUsername(), subtitleFont);
            subtitle.setAlignment(Paragraph.ALIGN_CENTER);
            subtitle.setSpacingAfter(20);
            document.add(subtitle);

            // Summary Info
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

            Paragraph summary = new Paragraph(String.format(
                    "Summary:\nTotal Income: $%s\nTotal Expenses: $%s\nNet Balance: $%s\n\n",
                    totalIncome, totalExpenses, balance), textFont);
            document.add(summary);

            // Table of Transactions
            PdfPTable table = new PdfPTable(5);
            table.setWidthPercentage(100);
            table.setWidths(new int[]{2, 2, 2, 4, 2});

            // Headers
            String[] headers = {"Date", "Type", "Category", "Description", "Amount"};
            for (String header : headers) {
                PdfPCell cell = new PdfPCell(new Paragraph(header, headerFont));
                cell.setBackgroundColor(new Color(59, 130, 246));
                cell.setPadding(6);
                cell.setHorizontalAlignment(PdfPCell.ALIGN_CENTER);
                table.addCell(cell);
            }

            // Data Rows
            for (Transaction t : transactions) {
                table.addCell(new Paragraph(t.getDate().toString(), textFont));
                table.addCell(new Paragraph(t.getType(), textFont));
                table.addCell(new Paragraph(t.getCategory(), textFont));
                table.addCell(new Paragraph(t.getDescription() != null ? t.getDescription() : "", textFont));
                
                String amountStr = "$" + t.getAmount().toString();
                if ("EXPENSE".equalsIgnoreCase(t.getType())) {
                    amountStr = "-" + amountStr;
                }
                table.addCell(new Paragraph(amountStr, textFont));
            }

            document.add(table);
            document.close();

        } catch (DocumentException ex) {
            // Log error
        }

        return new ByteArrayInputStream(out.toByteArray());
    }

    public String generateCsvReport(User user, List<Transaction> transactions) {
        StringBuilder csv = new StringBuilder();
        csv.append("Date,Type,Category,Description,Amount\n");
        for (Transaction t : transactions) {
            csv.append(t.getDate().toString()).append(",");
            csv.append(t.getType()).append(",");
            csv.append(t.getCategory()).append(",");
            csv.append("\"").append(t.getDescription() != null ? t.getDescription().replace("\"", "\"\"") : "").append("\",");
            csv.append(t.getAmount().toString()).append("\n");
        }
        return csv.toString();
    }
}
