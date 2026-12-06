package com.nexiq.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@ConfigurationProperties(prefix = "nexiq")
public class AppProperties {

    private Cors cors = new Cors();
    private Supabase supabase = new Supabase();
    private Ai ai = new Ai();
    private Admin admin = new Admin();

    public Cors getCors() {
        return cors;
    }

    public void setCors(Cors cors) {
        this.cors = cors;
    }

    public Supabase getSupabase() {
        return supabase;
    }

    public void setSupabase(Supabase supabase) {
        this.supabase = supabase;
    }

    public Ai getAi() {
        return ai;
    }

    public void setAi(Ai ai) {
        this.ai = ai;
    }

    public Admin getAdmin() {
        return admin;
    }

    public void setAdmin(Admin admin) {
        this.admin = admin;
    }

    public static class Cors {
        private List<String> allowedOrigins = new ArrayList<>(List.of("http://localhost:5173"));

        public List<String> getAllowedOrigins() {
            return allowedOrigins == null ? List.of("http://localhost:5173") : allowedOrigins;
        }

        public void setAllowedOrigins(List<String> allowedOrigins) {
            this.allowedOrigins = allowedOrigins == null ? new ArrayList<>(List.of("http://localhost:5173"))
                    : new ArrayList<>(allowedOrigins);
        }
    }

    public static class Supabase {
        private String url = "";
        private String publishableKey = "";

        public String getUrl() {
            return url == null ? "" : url;
        }

        public void setUrl(String url) {
            this.url = url == null ? "" : url;
        }

        public String getPublishableKey() {
            return publishableKey == null ? "" : publishableKey;
        }

        public void setPublishableKey(String publishableKey) {
            this.publishableKey = publishableKey == null ? "" : publishableKey;
        }
    }

    public static class Ai {
        private String provider = "auto";
        private String apiKey = "";
        private String model = "";
        private int dailyLimit = 15;

        public String getProvider() {
            return provider == null ? "auto" : provider;
        }

        public void setProvider(String provider) {
            this.provider = provider == null ? "auto" : provider;
        }

        public String getApiKey() {
            return apiKey == null ? "" : apiKey;
        }

        public void setApiKey(String apiKey) {
            this.apiKey = apiKey == null ? "" : apiKey;
        }

        public String getModel() {
            return model == null ? "" : model;
        }

        public void setModel(String model) {
            this.model = model == null ? "" : model;
        }

        public int getDailyLimit() {
            return dailyLimit;
        }

        public void setDailyLimit(int dailyLimit) {
            this.dailyLimit = dailyLimit;
        }
    }

    public static class Admin {
        private List<String> emails = new ArrayList<>();

        public List<String> getEmails() {
            return emails == null ? List.of() : emails;
        }

        public void setEmails(List<String> emails) {
            this.emails = emails == null ? new ArrayList<>() : new ArrayList<>(emails);
        }
    }
}
