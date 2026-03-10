# SendKaro - File Sharing Room

A modern, real-time file sharing web application that allows users to create private rooms and share files instantly using 6-digit codes or QR codes.

## Features

- **Room Creation**: Generate 6-digit room codes with QR codes for easy sharing
- **File Sharing**: Support for multiple file formats (PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, RTF)
- **Real-time Updates**: Files appear instantly for all room participants
- **Drag & Drop**: Intuitive file upload with drag and drop support
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Secure**: Built with Firebase security and file size limits

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Firebase Firestore (Real-time Database) & Firebase Storage
- **Deployment**: Vercel
- **UI**: Modern, responsive design with smooth animations

## Getting Started

### Prerequisites

- A web browser
- Firebase project with Firestore and Storage enabled
- Node.js (for local development)

### Installation

1. Clone or download the project files
2. Update Firebase configuration in `index.html` with your credentials
3. For local development:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser

### Firebase Setup

1. Create a new Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Firestore Database in test mode
3. Enable Firebase Storage
4. Update the Firebase configuration in `index.html` with your project credentials
5. Configure Firestore security rules:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /rooms/{roomId} {
         allow read, write: if true;
       }
     }
   }
   ```
6. Configure Storage security rules:
   ```
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /rooms/{roomId}/{allPaths=**} {
         allow read, write: if true;
       }
     }
   }
   ```

## Usage

### Creating a Room

1. Click "Create Room" on the main page
2. Click "Generate Room Code" to get a 6-digit code
3. Share the code or QR code with others
4. Click "Enter Room" to start sharing files

### Joining a Room

1. Click "Join Room" on the main page
2. Enter the 6-digit room code
3. Click "Join" to enter the room

### Sharing Files

1. Once in a room, drag and drop files into the upload area
2. Or click the upload zone to select files
3. Files will appear instantly for all participants
4. Click the download button to save files

## Supported File Types

- PDF documents (.pdf)
- Microsoft Word (.doc, .docx)
- Microsoft PowerPoint (.ppt, .pptx)
- Microsoft Excel (.xls, .xlsx)
- Text files (.txt, .text, .rtf)

Maximum file size: 50MB per file

## Deployment

### Vercel Deployment

1. Push your code to a Git repository
2. Connect your repository to Vercel
3. Deploy - Vercel will automatically detect and deploy the static site

### Manual Deployment

1. Run `npm run build` (though this is a static site)
2. Upload the files to any static hosting service

## Project Structure

```
sendkaro/
├── index.html          # Main HTML file
├── styles.css          # Complete styling
├── script.js           # Main application logic
├── package.json        # Project metadata
├── vercel.json         # Vercel configuration
└── README.md           # This file
```

## Security Considerations

- Files are stored in Firebase Storage with appropriate rules
- Room codes are 6-digit numbers (1M possible combinations)
- File type restrictions prevent malicious uploads
- File size limits prevent abuse
- HTTPS enforced for all connections

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the package.json file for details.

## Support

For issues and questions:
- Check the Firebase configuration
- Verify Firestore and Storage rules
- Ensure all files are uploaded correctly
- Test with different browsers and devices

## Future Enhancements

- User authentication
- File preview functionality
- Room expiration settings
- Advanced file management
- Chat functionality within rooms
- File versioning
- Bulk download options
