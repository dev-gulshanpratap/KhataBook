package com.khatabook.model;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public class Transaction {

    public enum Type { CREDIT, DEBIT }

    private int    transactionId;
    private int    customerId;
    private Type   type;
    private double amount;
    private String description;
    private String date;

    private static final DateTimeFormatter FMT =
        DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");

    // ── Constructors ──────────────────────────────
    public Transaction() {}

    public Transaction(int transactionId, int customerId, Type type,
                       double amount, String description) {
        this.transactionId = transactionId;
        this.customerId    = customerId;
        this.type          = type;
        this.amount        = amount;
        this.description   = description;
        this.date          = LocalDateTime.now().format(FMT);
    }

    public Transaction(int transactionId, int customerId, Type type,
                       double amount, String description, String date) {
        this.transactionId = transactionId;
        this.customerId    = customerId;
        this.type          = type;
        this.amount        = amount;
        this.description   = description;
        this.date          = date;
    }

    // ── Getters & Setters ─────────────────────────
    public int    getTransactionId()  { return transactionId; }
    public int    getCustomerId()     { return customerId; }
    public Type   getType()           { return type; }
    public double getAmount()         { return amount; }
    public String getDescription()    { return description; }
    public String getDate()           { return date; }

    public void setTransactionId(int i)   { this.transactionId = i; }
    public void setCustomerId(int i)      { this.customerId = i; }
    public void setType(Type t)           { this.type = t; }
    public void setAmount(double a)       { this.amount = a; }
    public void setDescription(String d)  { this.description = d; }
    public void setDate(String d)         { this.date = d; }

    // ── File I/O helpers ──────────────────────────
    // Format: txnId,customerId,type,amount,description,date
    public String toFileString() {
        return transactionId + "," + customerId + "," + type + ","
             + amount + "," + description + "," + date;
    }

    public static Transaction fromFileString(String line) {
        String[] p = line.split(",", 6);
        if (p.length < 6) return null;
        return new Transaction(
            Integer.parseInt(p[0].trim()),
            Integer.parseInt(p[1].trim()),
            Type.valueOf(p[2].trim()),
            Double.parseDouble(p[3].trim()),
            p[4].trim(),
            p[5].trim()
        );
    }
}
