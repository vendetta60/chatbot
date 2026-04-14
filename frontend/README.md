# Frontend Configuration

## Environment Variables

Before building the frontend for production, make sure to set the following environment variables in a `.env` file:

```bash
VITE_API_BASE=https://chatbot.ao.az
VITE_BG_IMAGE=/assets/image.png
VITE_BG_OPACITY=0.16
VITE_BG_SIZE=70vmin
```

## Development vs Production

### Development
For local development, you can use:
```bash
VITE_API_BASE=http://localhost:7000
```

### Production
For production deployment:
```bash
VITE_API_BASE=https://chatbot.ao.az
```

## Building for Production

To build the frontend for production:

```bash
npm run build
```

The built files will be in the `dist` directory and should be served by Nginx.

## Testing the Build

To test the production build locally:

```bash
npm run preview
```

This will serve the built files on `http://localhost:4173` for testing.