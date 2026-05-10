package com.khatabook;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class Main {
    public static void main(String[] args) {
        SpringApplication.run(Main.class, args);
        System.out.println("╔══════════════════════════════════════╗");
        System.out.println("║   KhataBook API running on :8080     ║");
        System.out.println("╚══════════════════════════════════════╝");
    }
}
