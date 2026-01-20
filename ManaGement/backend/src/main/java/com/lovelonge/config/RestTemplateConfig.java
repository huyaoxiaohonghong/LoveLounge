package com.lovelonge.config;

import org.apache.hc.client5.http.classic.HttpClient;
import org.apache.hc.client5.http.config.RequestConfig;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.client5.http.io.HttpClientConnectionManager;
import org.apache.hc.client5.http.ssl.SSLConnectionSocketFactory;
import org.apache.hc.client5.http.ssl.SSLConnectionSocketFactoryBuilder;
import org.apache.hc.core5.ssl.SSLContextBuilder;
import org.apache.hc.core5.ssl.TrustStrategy;
import org.apache.hc.core5.util.Timeout;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;

import javax.net.ssl.SSLContext;
import java.security.cert.X509Certificate;

/**
 * RestTemplate 配置
 * 解决 SSL 握手问题
 */
@Configuration
public class RestTemplateConfig {

        @Bean
        public RestTemplate restTemplate() throws Exception {
                // 信任所有证书（仅用于开发环境）
                TrustStrategy acceptingTrustStrategy = (X509Certificate[] chain, String authType) -> true;

                SSLContext sslContext = SSLContextBuilder.create()
                                .loadTrustMaterial(null, acceptingTrustStrategy)
                                .build();

                SSLConnectionSocketFactory sslSocketFactory = SSLConnectionSocketFactoryBuilder.create()
                                .setSslContext(sslContext)
                                .build();

                HttpClientConnectionManager connectionManager = PoolingHttpClientConnectionManagerBuilder.create()
                                .setSSLSocketFactory(sslSocketFactory)
                                .build();

                // 配置超时
                RequestConfig requestConfig = RequestConfig.custom()
                                .setConnectTimeout(Timeout.ofSeconds(30))
                                .setResponseTimeout(Timeout.ofSeconds(60))
                                .build();

                HttpClient httpClient = HttpClients.custom()
                                .setConnectionManager(connectionManager)
                                .setDefaultRequestConfig(requestConfig)
                                .build();

                HttpComponentsClientHttpRequestFactory factory = new HttpComponentsClientHttpRequestFactory(httpClient);

                return new RestTemplate(factory);
        }
}
