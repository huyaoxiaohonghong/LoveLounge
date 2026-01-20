package com.lovelonge;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * LoveLonge Management System Application
 *
 * @author LoveLonge
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class LoveLongeApplication {

    public static void main(String[] args) {
        SpringApplication.run(LoveLongeApplication.class, args);
        System.out.println("====================================");
        System.out.println("  LoveLonge Backend Started!");
        System.out.println("  API Doc: http://localhost:8080/doc.html");
        System.out.println("====================================");
    }
}
