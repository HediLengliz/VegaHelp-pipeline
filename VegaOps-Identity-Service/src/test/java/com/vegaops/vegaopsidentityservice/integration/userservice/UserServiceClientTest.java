package com.vegaops.vegaopsidentityservice.integration.userservice;

import com.vegaops.vegaopsidentityservice.integration.userservice.dto.PageResponse;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceResponse;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class UserServiceClientTest {

    private RestClient restClient;
    private UserServiceClient client;

    @BeforeEach
    void setUp() {
        restClient = mock(RestClient.class);
        client = new UserServiceClient(restClient);
        ReflectionTestUtils.setField(client, "baseUrl", "http://user-service:8085");
        ReflectionTestUtils.setField(client, "apiToken", "token");
        ReflectionTestUtils.setField(client, "defaultStaffPassword", "Default#123");
    }

    @Test
    @SuppressWarnings({"rawtypes", "unchecked"})
    void fetchUsersReturnsPageOnSuccessAndThrowsOnFailure() {
        RestClient.RequestHeadersUriSpec getUriSpec = mock(RestClient.RequestHeadersUriSpec.class);
        RestClient.RequestHeadersSpec headersSpec = mock(RestClient.RequestHeadersSpec.class);
        RestClient.ResponseSpec responseSpec = mock(RestClient.ResponseSpec.class);

        when(restClient.get()).thenReturn(getUriSpec);
        when(getUriSpec.uri(anyString())).thenReturn(headersSpec);
        when(headersSpec.header(HttpHeaders.AUTHORIZATION, "Bearer token")).thenReturn(headersSpec);
        when(headersSpec.retrieve()).thenReturn(responseSpec);

        UserServiceResponse<PageResponse<UserServiceUserDto>> ok = new UserServiceResponse<>();
        ok.setSuccess(true);
        PageResponse<UserServiceUserDto> page = new PageResponse<>();
        page.setContent(List.of(new UserServiceUserDto()));
        ok.setData(page);

        when(responseSpec.body(any(ParameterizedTypeReference.class))).thenReturn(ok);

        assertEquals(1, client.fetchUsers(0, 10).getContent().size());

        UserServiceResponse<PageResponse<UserServiceUserDto>> bad = new UserServiceResponse<>();
        bad.setSuccess(false);
        bad.setMessage("failed");
        when(responseSpec.body(any(ParameterizedTypeReference.class))).thenReturn(bad);

        assertThrows(IllegalStateException.class, () -> client.fetchUsers(0, 10));
    }

    @Test
    void createUserCoversSuccessFallbackAndException() {
        ReflectionTestUtils.setField(client, "apiToken", "");
        RestClient.RequestBodyUriSpec postSpec = mock(RestClient.RequestBodyUriSpec.class);
        RestClient.RequestBodySpec bodySpec = mock(RestClient.RequestBodySpec.class);
        RestClient.ResponseSpec responseSpec = mock(RestClient.ResponseSpec.class);

        when(restClient.post()).thenReturn(postSpec);
        when(postSpec.uri("http://user-service:8085/users/internal/provision")).thenReturn(bodySpec);
        when(bodySpec.contentType(MediaType.APPLICATION_JSON)).thenReturn(bodySpec);
        when(bodySpec.body(any(java.util.Map.class))).thenReturn(bodySpec);
        when(bodySpec.retrieve()).thenReturn(responseSpec);

        UserServiceResponse<UserServiceUserDto> ok = new UserServiceResponse<>();
        ok.setSuccess(true);
        UserServiceUserDto created = new UserServiceUserDto();
        created.setEmail("john@x.com");
        ok.setData(created);
        when(responseSpec.body(any(ParameterizedTypeReference.class))).thenReturn(ok);

        UserServiceUserDto result = client.createUser("john", "john@x.com", "John", "D", "ADMIN", "Pass#1",
                "john@x.com", "ad-1", "John D", "IT", "Lead");
        assertNotNull(result);

        UserServiceResponse<UserServiceUserDto> bad = new UserServiceResponse<>();
        bad.setSuccess(false);
        bad.setMessage("exists");
        when(responseSpec.body(any(ParameterizedTypeReference.class))).thenReturn(bad);
        assertNull(client.createUser("john", "john@x.com", "John", "D", "ADMIN", "", null, null, null, null, null));

        when(restClient.post()).thenThrow(new RuntimeException("network"));
        assertNull(client.createUser("john", "john@x.com", "John", "D", "ADMIN", "Pass#1"));
    }
}