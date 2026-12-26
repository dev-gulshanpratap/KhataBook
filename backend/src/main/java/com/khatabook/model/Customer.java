package com.khatabook.model;

import com.khatabook.util.CsvUtils;

import java.util.List;

public class Customer {

    private int id;
    private String name;
    private String phone;
    private String address;

    // ── Constructors ──────────────────────────────
    public Customer() {}

    public Customer(int id, String name, String phone, String address) {
        this.id = id;
        this.name = CsvUtils.sanitizeText(name);
        this.phone = CsvUtils.sanitizeText(phone);
        this.address = CsvUtils.sanitizeText(address);
    }

    // ── Getters & Setters ─────────────────────────
    public int getId() { return id; }
    public String getName() { return name; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }

    public void setId(int id) { this.id = id; }
    public void setName(String name) { this.name = CsvUtils.sanitizeText(name); }
    public void setPhone(String phone) { this.phone = CsvUtils.sanitizeText(phone); }
    public void setAddress(String address) { this.address = CsvUtils.sanitizeText(address); }

    // ── File I/O helpers ──────────────────────────
    // Format (RFC 4180 CSV): id,name,phone,address
    public String toFileString() {
        return CsvUtils.formatRow(
            String.valueOf(id),
            name,
            phone,
            address
        );
    }

    public static Customer fromFileString(String line) {
        List<String> p = CsvUtils.parseLine(line);
        if (p.size() < 4) return null;
        try {
            int id = Integer.parseInt(p.get(0).trim());
            if (id <= 0) return null;
            return new Customer(
                id,
                p.get(1).trim(),
                p.get(2).trim(),
                p.get(3).trim()
            );
        } catch (NumberFormatException e) {
            return null;
        }
    }

    @Override
    public String toString() {
        return "Customer{id=" + id + ", name=" + name + ", phone=" + phone + "}";
    }
}
