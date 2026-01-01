# Hospital Bulk Processing System

A comprehensive web application for bulk uploading and managing hospital records through CSV files, with integration to the Hospital Directory API.

## Features

### Backend
- **CSV Upload & Validation**: Upload CSV files with hospital data (max 20 hospitals per batch)
- **Batch Processing**: Automated workflow that creates hospitals via the Hospital Directory API
- **Batch Activation**: Automatically activates all hospitals in a batch after successful processing
- **Error Handling**: Comprehensive error tracking and reporting for failed hospital creations
- **Real-time Progress**: Track processing status and results in real-time
- **Database Persistence**: Store batch history and processing results

### Frontend
- **Admin Dashboard**: Authenticated interface for managing bulk operations
- **CSV Upload Interface**: Drag-and-drop file upload with format validation
- **Batch Management**: View all batches with filtering and search capabilities
- **Batch Details**: Detailed view of processing results for each batch
- **Real-time Updates**: Automatic refresh of batch status and progress
- **Error Display**: Clear visualization of validation and processing errors

## CSV Format

The CSV file must include the following columns:

- **name** (required) - Hospital name
- **address** (required) - Hospital address  
- **phone** (optional) - Hospital phone number

Example CSV:
```csv
name,address,phone
General Hospital,123 Main St,555-1234
City Medical Center,456 Oak Ave,555-5678
Regional Clinic,789 Pine Rd,
```

## Technical Stack

- **Frontend**: React 19, Tailwind CSS 4, shadcn/ui components
- **Backend**: Express 4, tRPC 11, Node.js
- **Database**: MySQL/TiDB with Drizzle ORM
- **Authentication**: Manus OAuth
- **Testing**: Vitest with comprehensive test coverage
- **Deployment**: Manus hosting platform

## API Integration

This system integrates with the Hospital Directory API:
- **Base URL**: https://hospital-directory.onrender.com
- **Endpoints Used**:
  - `POST /hospitals/` - Create individual hospital
  - `GET /hospitals/batch/{batch_id}` - Get hospitals by batch
  - `PATCH /hospitals/batch/{batch_id}/activate` - Activate batch
  - `DELETE /hospitals/batch/{batch_id}` - Delete batch

## Project Structure

```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── pages/         # Page components
│   │   │   ├── Dashboard.tsx      # Main dashboard
│   │   │   ├── UploadCSV.tsx      # CSV upload interface
│   │   │   └── BatchDetails.tsx   # Batch details view
│   │   └── components/    # Reusable UI components
├── server/                # Backend API
│   ├── routers.ts        # tRPC procedures
│   ├── db.ts             # Database operations
│   ├── csvParser.ts      # CSV parsing and validation
│   ├── batchProcessor.ts # Batch processing logic
│   └── hospitalDirectoryApi.ts # External API client
├── drizzle/              # Database schema and migrations
│   └── schema.ts
└── tests/                # Test files
```

## Development

### Prerequisites
- Node.js 22+
- pnpm package manager
- MySQL/TiDB database

### Setup
```bash
# Install dependencies
pnpm install

# Push database schema
pnpm db:push

# Start development server
pnpm dev

# Run tests
pnpm test
```

### Environment Variables
All required environment variables are automatically injected by the Manus platform:
- Database connection
- OAuth configuration
- API keys and secrets

## Testing

The project includes comprehensive test coverage:
- **CSV Parser Tests**: Validation and parsing logic (15 tests)
- **Batch Processor Tests**: Batch workflow and status tracking (3 tests)
- **API Endpoint Tests**: tRPC procedures and integration (7 tests)
- **Authentication Tests**: OAuth and session management (1 test)

Run tests with: `pnpm test`

## Deployment

The application is deployed on the Manus hosting platform with:
- Automatic SSL certificates
- Built-in authentication
- Database provisioning
- Environment variable management
- Health checks and monitoring

To deploy:
1. Create a checkpoint in the Manus interface
2. Click the "Publish" button
3. Access via the provided manus.space domain

## Usage

1. **Login**: Authenticate using Manus OAuth
2. **Upload CSV**: Click "Upload CSV" and select or drag-drop a CSV file
3. **Validate**: System automatically validates CSV format
4. **Process**: Click "Upload and Process" to start batch processing
5. **Monitor**: View real-time progress on the batch details page
6. **Review**: Check processing results and any errors

## Batch Processing Workflow

1. CSV file is uploaded and validated
2. Unique batch ID (UUID) is generated
3. Batch record is created in database
4. For each hospital in CSV:
   - Call Hospital Directory API to create hospital
   - Record success/failure in database
5. If all hospitals succeed, activate the batch
6. Return comprehensive results with timing and status

## Error Handling

The system handles various error scenarios:
- Invalid CSV format
- Missing required fields
- Exceeding 20 hospital limit
- Hospital Directory API failures
- Network timeouts
- Database errors

All errors are logged and displayed to the user with clear messages.

## Performance

- Maximum 20 hospitals per batch (enforced)
- Average processing time: ~250 seconds for 20 hospitals
- Automatic batch activation on success
- Real-time progress updates
- Optimistic UI updates for better UX

## Security

- OAuth-based authentication
- Protected API endpoints
- User-scoped batch access
- SQL injection prevention via Drizzle ORM
- Input validation and sanitization

## License

MIT

## Support

For issues or questions, please contact the development team or submit an issue in the repository.
