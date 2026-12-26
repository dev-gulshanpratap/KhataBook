package com.khatabook.model;

import com.khatabook.util.CsvUtils;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

public class Transaction {

    public enum Type { CREDIT, DEBIT }

    public static final DateTimeFormatter DATE_FORMATTER =
        DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");

    private int transactionId;
    private int customerId;
    private Type type;
    private double amount;
    private String description;
    private String date;
    private String paymentMode;

    // ── Constructors ──────────────────────────────
    public Transaction() {
        this.paymentMode = "";
    }

    public Transaction(int transactionId, int customerId, Type type,
                       double amount, String description) {
        this(transactionId, customerId, type, amount, description,
            LocalDateTime.now().format(DATE_FORMATTER), "");
    }

    public Transaction(int transactionId, int customerId, Type type,
                       double amount, String description, String date) {
        this(transactionId, customerId, type, amount, description, date, "");
    }

    public Transaction(int transactionId, int customerId, Type type,
                       double amount, String description, String date,
                       String paymentMode) {
        this.transactionId = transactionId;
        this.customerId = customerId;
        this.type = type;
        this.amount = amount;
        this.description = CsvUtils.sanitizeText(description);
        this.date = CsvUtils.sanitizeText(date);
        this.paymentMode = CsvUtils.sanitizeText(paymentMode).toUpperCase();
    }

    // ── Getters & Setters ─────────────────────────
    public int getTransactionId() { return transactionId; }
    public int getCustomerId() { return customerId; }
    public Type getType() { return type; }
    public double getAmount() { return amount; }
    public String getDescription() { return description; }
    public String getDate() { return date; }
    public String getPaymentMode() { return paymentMode == null ? "" : paymentMode; }

    public void setTransactionId(int i) { this.transactionId = i; }
    public void setCustomerId(int i) { this.customerId = i; }
    public void setType(Type t) { this.type = t; }
    public void setAmount(double a) { this.amount = a; }
    public void setDescription(String d) { this.description = CsvUtils.sanitizeText(d); }
    public void setDate(String d) { this.date = CsvUtils.sanitizeText(d); }
    public void setPaymentMode(String m) {
        this.paymentMode = CsvUtils.sanitizeText(m).toUpperCase();
    }

    // ── File I/O helpers ──────────────────────────
    // Legacy format (6 cols): txnId,customerId,type,amount,description,date
    // Extended format (7 cols): txnId,customerId,type,amount,description,date,paymentMode
    public String toFileString() {
        String mode = getPaymentMode();
        if (mode.isEmpty()) {
            return CsvUtils.formatRow(
                String.valueOf(transactionId),
                String.valueOf(customerId),
                type.name(),
                String.valueOf(amount),
                description,
                date
            );
        }
        return CsvUtils.formatRow(
            String.valueOf(transactionId),
            String.valueOf(customerId),
            type.name(),
            String.valueOf(amount),
            description,
            date,
            mode
        );
    }

    public static Transaction fromFileString(String line) {
        List<String> p = CsvUtils.parseLine(line);
        if (p.size() < 6) return null;
        try {
            int txnId = Integer.parseInt(p.get(0).trim());
            int custId = Integer.parseInt(p.get(1).trim());
            Type type = Type.valueOf(p.get(2).trim().toUpperCase());
            double amount = Double.parseDouble(p.get(3).trim());
            if (txnId <= 0 || custId <= 0 || !Double.isFinite(amount) || amount <= 0) {
                return null;
            }
            String desc = p.get(4).trim();
            String date = p.get(5).trim();
            String paymentMode = p.size() >= 7 ? p.get(6).trim().toUpperCase() : "";
            return new Transaction(txnId, custId, type, amount, desc, date, paymentMode);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
