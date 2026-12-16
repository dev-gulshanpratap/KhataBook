package com.khatabook;

import com.khatabook.controller.KhataController;
import com.khatabook.repository.FileHandler;
import com.khatabook.service.KhataService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.nio.file.Path;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class KhataControllerTest {

    @TempDir
    Path tempDir;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        KhataService service = new KhataService(new FileHandler(tempDir.toString()));
        mockMvc = MockMvcBuilders.standaloneSetup(new KhataController(service)).build();
    }

    @Test
    void createsCustomerRecordsTransactionAndFetchesSummary() throws Exception {
        mockMvc.perform(post("/api/customers")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Rohan\",\"phone\":\"9876501234\",\"address\":\"Kanpur\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.customer.id").value(1));

        mockMvc.perform(post("/api/transactions")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"customerId\":1,\"type\":\"CREDIT\",\"amount\":900,\"description\":\"Order\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.balance").value(900.0));

        mockMvc.perform(get("/api/customers/1/ledger"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.netBalance").value(900.0));

        mockMvc.perform(get("/api/summary"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalCustomers").value(1))
            .andExpect(jsonPath("$.totalToCollect").value(900.0));
    }

    @Test
    void returnsNotFoundForMissingCustomerLedger() throws Exception {
        mockMvc.perform(get("/api/customers/999/ledger"))
            .andExpect(status().isNotFound());
    }
}
