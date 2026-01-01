# Deployment Instructions

## Quick Deployment to Render

### Option 1: Automatic Deployment (Recommended)

1. **Push to GitHub**
   ```bash
   # Create a new repository on GitHub
   # Then push your code
   git remote add origin https://github.com/YOUR_USERNAME/hospital-bulk-api.git
   git branch -M main
   git push -u origin main
   ```

2. **Connect to Render**
   - Go to [Render Dashboard](https://dashboard.render.com/)
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Render will auto-detect the `render.yaml` configuration

3. **Deploy**
   - Click "Create Web Service"
   - Render will automatically build and deploy
   - Your API will be live at: `https://your-app-name.onrender.com`

### Option 2: Manual Deployment

1. **Create Web Service**
   - Go to Render Dashboard
   - Click "New +" → "Web Service"
   - Choose "Build and deploy from a Git repository"

2. **Configure Service**
   - **Name**: hospital-bulk-api
   - **Environment**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`

3. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment to complete

## Local Docker Deployment

### Using Docker

```bash
# Build the image
docker build -t hospital-bulk-api .

# Run the container
docker run -d -p 8000:8000 --name hospital-api hospital-bulk-api

# Check logs
docker logs -f hospital-api

# Stop the container
docker stop hospital-api
```

### Using docker-compose

```bash
# Start the service
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the service
docker-compose down
```

## Verifying Deployment

### Health Check
```bash
curl https://your-app-name.onrender.com/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-01T00:00:00.000000",
  "batches_in_memory": 0
}
```

### API Documentation
Visit: `https://your-app-name.onrender.com/docs`

## Testing the Deployed API

### Using curl

```bash
# Validate CSV
curl -X POST "https://your-app-name.onrender.com/hospitals/validate" \
  -F "file=@sample.csv"

# Upload CSV
curl -X POST "https://your-app-name.onrender.com/hospitals/bulk" \
  -F "file=@sample.csv"

# Get batch status
curl "https://your-app-name.onrender.com/hospitals/batch/{batch_id}"

# List all batches
curl "https://your-app-name.onrender.com/hospitals/batches"
```

### Using Python

```python
import httpx

BASE_URL = "https://your-app-name.onrender.com"

# Upload CSV
with open("sample.csv", "rb") as f:
    response = httpx.post(
        f"{BASE_URL}/hospitals/bulk",
        files={"file": f},
        timeout=60.0
    )
    print(response.json())
```

## Environment Variables

No environment variables are required for basic deployment. The API uses:
- In-memory storage (no database needed)
- Public Hospital Directory API (no API key needed)

## Performance Considerations

### Render Free Tier
- Service spins down after 15 minutes of inactivity
- First request after spin-down may take 30-60 seconds
- Upgrade to paid tier for always-on service

### Timeouts
- Default request timeout: 30 seconds
- Batch processing time: ~2.5 seconds per hospital
- Maximum batch size: 20 hospitals (~50 seconds total)

## Monitoring

### Health Checks
Render automatically monitors the `/health` endpoint:
- Interval: 30 seconds
- Timeout: 3 seconds
- Retries: 3 attempts

### Logs
View logs in Render Dashboard:
- Real-time log streaming
- Historical logs available
- Filter by severity

## Troubleshooting

### Service Won't Start
1. Check build logs in Render Dashboard
2. Verify `requirements.txt` is correct
3. Ensure Python version is 3.8+

### API Returns Errors
1. Check application logs
2. Verify Hospital Directory API is accessible
3. Test with sample CSV file

### Slow Response Times
1. Check if service is spinning up (free tier)
2. Verify Hospital Directory API response time
3. Consider upgrading to paid tier

## Scaling

### Horizontal Scaling
Render supports automatic scaling:
- Go to service settings
- Enable "Auto-Scaling"
- Set min/max instances

### Vertical Scaling
Upgrade instance type:
- Starter: 512 MB RAM
- Standard: 2 GB RAM
- Pro: 4 GB RAM

## Security

### HTTPS
- Automatic SSL/TLS certificates
- All traffic encrypted by default

### CORS
- Currently allows all origins
- Update `main.py` to restrict origins in production

### Rate Limiting
- Not implemented by default
- Consider adding for production use

## Backup and Recovery

### Data Persistence
⚠️ **Important**: This API uses in-memory storage
- Data is lost when service restarts
- For production, migrate to persistent storage (PostgreSQL, Redis)

### Disaster Recovery
- Code is version controlled in Git
- Redeploy from repository if needed
- No data backup needed (in-memory storage)

## Cost Estimation

### Render Pricing
- **Free Tier**: $0/month (with limitations)
- **Starter**: $7/month (512 MB RAM, always-on)
- **Standard**: $25/month (2 GB RAM, auto-scaling)

### Hospital Directory API
- Public API, no cost
- Check their documentation for rate limits

## Support

For deployment issues:
- Render Documentation: https://render.com/docs
- Render Community: https://community.render.com
- API Documentation: https://your-app-name.onrender.com/docs

---

**Ready to deploy!** 🚀
