package com.khatabook.model;

public class Customer {

    private int id;
    private String name;
    private String phone;
    private String address;

    // ── Constructors ──────────────────────────────
    public Customer() {}

    public Customer(int id, String name, String phone, String address) {
        this.id      = id;
        this.name    = name;
        this.phone   = phone;
        this.address = address;
    }

    // ── Getters & Setters ─────────────────────────
    public int    getId()      { return id; }
    public String getName()    { return name; }
    public String getPhone()   { return phone; }
    public String getAddress() { return address; }

    public void setId(int id)          { this.id = id; }
    public void setName(String name)   { this.name = name; }
    public void setPhone(String phone) { this.phone = phone; }
    public void setAddress(String address) { this.address = address; }

    // ── File I/O helpers ──────────────────────────
    // Format: id,name,phone,address
    public String toFileString() {
        return id + "," + name + "," + phone + "," + address;
    }

    public static Customer fromFileString(String line) {
        String[] p = line.split(",", 4);
        if (p.length < 4) return null;
        return new Customer(
            Integer.parseInt(p[0].trim()),
            p[1].trim(), p[2].trim(), p[3].trim()
        );
    }

    @Override
    public String toString() {
        return "Customer{id=" + id + ", name=" + name + ", phone=" + phone + "}";
    }
}
