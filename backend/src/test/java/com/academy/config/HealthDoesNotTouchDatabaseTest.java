package com.academy.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;

import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Render polls /actuator/health every few seconds and the keep-alive job every 10 minutes. If that
 * reaches the database, Neon can never scale to zero and the free monthly compute quota runs out.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HealthDoesNotTouchDatabaseTest {

    @Autowired
    MockMvc mvc;
    @MockitoSpyBean
    DataSource dataSource;

    @Test
    void healthCheckOpensNoDatabaseConnection() throws Exception {
        clearInvocations(dataSource);
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        verify(dataSource, never()).getConnection();
    }
}
