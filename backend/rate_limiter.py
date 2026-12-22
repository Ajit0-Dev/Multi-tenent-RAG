"""
Rate limiting middleware for FastAPI.
Prevents abuse by limiting requests per IP address.
"""
from fastapi import Request, HTTPException
from collections import defaultdict
from datetime import datetime, timedelta
import asyncio

class RateLimiter:
    def __init__(self, requests_per_minute: int = 60):
        self.requests_per_minute = requests_per_minute
        self.requests = defaultdict(list)
        self.cleanup_task = None
    
    async def check_rate_limit(self, request: Request):
        """Check if request exceeds rate limit."""
        client_ip = request.client.host
        now = datetime.now()
        minute_ago = now - timedelta(minutes=1)
        
        # Clean old requests
        self.requests[client_ip] = [
            req_time for req_time in self.requests[client_ip]
            if req_time > minute_ago
        ]
        
        # Check limit
        if len(self.requests[client_ip]) >= self.requests_per_minute:
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded. Maximum {self.requests_per_minute} requests per minute."
            )
        
        # Add current request
        self.requests[client_ip].append(now)
    
    async def cleanup_old_entries(self):
        """Periodically cleanup old entries to prevent memory leak."""
        while True:
            await asyncio.sleep(300)  # Run every 5 minutes
            now = datetime.now()
            minute_ago = now - timedelta(minutes=1)
            
            # Remove IPs with no recent requests
            ips_to_remove = []
            for ip, times in self.requests.items():
                self.requests[ip] = [t for t in times if t > minute_ago]
                if not self.requests[ip]:
                    ips_to_remove.append(ip)
            
            for ip in ips_to_remove:
                del self.requests[ip]

# Global rate limiter instance
rate_limiter = RateLimiter(requests_per_minute=60)
