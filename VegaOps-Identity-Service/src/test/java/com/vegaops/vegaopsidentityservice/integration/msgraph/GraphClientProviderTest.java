package com.vegaops.vegaopsidentityservice.integration.msgraph;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GraphClientProviderTest {

    @Test
    void initExitsEarlyWhenDisabledOrMissingConfig() {
        GraphClientProvider provider = new GraphClientProvider();

        ReflectionTestUtils.setField(provider, "enabled", false);
        ReflectionTestUtils.setField(provider, "tenantId", "");
        ReflectionTestUtils.setField(provider, "clientId", "");
        ReflectionTestUtils.setField(provider, "clientSecret", "");
        provider.init();

        assertFalse(provider.isReady());
        assertNull(provider.getClient());
    }

    @Test
    void accessTokenReturnsNullWhenCredentialMissing() {
        GraphClientProvider provider = new GraphClientProvider();
        assertNull(provider.getAccessToken());
    }

    @Test
    void isReadyReflectsInternalStateWhenClientIsInjected() {
        GraphClientProvider provider = new GraphClientProvider();
        ReflectionTestUtils.setField(provider, "enabled", true);
        ReflectionTestUtils.setField(provider, "clientReady", true);
        ReflectionTestUtils.setField(provider, "client",
                mock(com.microsoft.graph.requests.GraphServiceClient.class));
        assertTrue(provider.isReady());
    }

    @Test
    void initConfiguresClientWhenEnabledAndConfigured() {
        GraphClientProvider provider = new GraphClientProvider();
        ReflectionTestUtils.setField(provider, "enabled", true);
        ReflectionTestUtils.setField(provider, "tenantId", "tenant");
        ReflectionTestUtils.setField(provider, "clientId", "client");
        ReflectionTestUtils.setField(provider, "clientSecret", "secret");

        provider.init();
        assertTrue(provider.isReady());
        assertNotNull(provider.getClient());
        
        // At this point credential is not null, so getAccessToken will reach the try block
        assertNull(provider.getAccessToken()); // it fails because it cannot reach the actual network
    }
}