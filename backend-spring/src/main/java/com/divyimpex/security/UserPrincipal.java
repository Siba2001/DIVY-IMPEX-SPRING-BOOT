package com.divyimpex.security;

public class UserPrincipal {
    private final String id;
    private final String username;
    private final String role;
    private final String name;
    private final String workerId;
    private final boolean portalSession;

    public UserPrincipal(String id, String username, String role, String name, String workerId, boolean portalSession) {
        this.id = id;
        this.username = username;
        this.role = role;
        this.name = name;
        this.workerId = workerId;
        this.portalSession = portalSession;
    }

    public String getId() { return id; }
    public String getUsername() { return username; }
    public String getRole() { return role; }
    public String getName() { return name; }
    public String getWorkerId() { return workerId; }
    public boolean isPortalSession() { return portalSession; }
}
