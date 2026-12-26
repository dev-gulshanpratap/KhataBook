package com.khatabook.util;

import java.util.ArrayList;
import java.util.List;

/**
 * RFC 4180 CSV helpers for safe flat-file persistence and spreadsheet exports.
 */
public final class CsvUtils {

    private CsvUtils() {}

    /**
     * Normalizes user text for single-line storage by stripping control characters
     * (newlines/carriage returns) and trimming surrounding whitespace.
     */
    public static String sanitizeText(String value) {
        if (value == null) {
            return "";
        }
        return value
            .replace("\r\n", " ")
            .replace('\r', ' ')
            .replace('\n', ' ')
            .replace('\t', ' ')
            .trim();
    }

    /**
     * Escapes a single value for RFC 4180 CSV persistence.
     */
    public static String escapeField(String value) {
        String safe = value == null ? "" : value;
        boolean needsQuotes = safe.indexOf(',') >= 0
            || safe.indexOf('"') >= 0
            || safe.indexOf('\n') >= 0
            || safe.indexOf('\r') >= 0;
        if (!needsQuotes) {
            return safe;
        }
        return "\"" + safe.replace("\"", "\"\"") + "\"";
    }

    /**
     * Escapes a value for user-facing CSV export while neutralizing formula injection
     * in spreadsheet applications (Excel / Google Sheets).
     */
    public static String escapeExportField(String value) {
        String safe = sanitizeText(value);
        if (!safe.isEmpty()) {
            char first = safe.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
                safe = "'" + safe;
            }
        }
        return escapeField(safe);
    }

    /**
     * Joins fields into a single RFC 4180 CSV line for storage.
     */
    public static String formatRow(String... fields) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < fields.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(escapeField(fields[i]));
        }
        return sb.toString();
    }

    /**
     * Joins fields into a single spreadsheet-safe CSV line for export.
     */
    public static String formatExportRow(String... fields) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < fields.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(escapeExportField(fields[i]));
        }
        return sb.toString();
    }

    /**
     * Parses a single RFC 4180 CSV line. Fully backwards-compatible with legacy unquoted lines.
     */
    public static List<String> parseLine(String line) {
        List<String> fields = new ArrayList<>();
        if (line == null) {
            return fields;
        }
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (inQuotes) {
                if (c == '"') {
                    if (i + 1 < line.length() && line.charAt(i + 1) == '"') {
                        current.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    current.append(c);
                }
            } else {
                if (c == '"' && current.length() == 0) {
                    inQuotes = true;
                } else if (c == ',') {
                    fields.add(current.toString());
                    current.setLength(0);
                } else {
                    current.append(c);
                }
            }
        }
        fields.add(current.toString());
        return fields;
    }
}
