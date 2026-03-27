# Data Persistence Guide

## How Data is Stored

This Timetable Scheduler application uses **browser localStorage** for data persistence. All data is automatically saved to your browser's local storage whenever you:

- Add a new faculty member
- Add a new classroom/lab
- Add a new division
- Add a new time slot
- Schedule a lecture
- Delete any of the above items

## Key Features

### ✅ Automatic Saving
- **No manual save required** - All changes are instantly saved to localStorage
- Data persists across browser sessions and page refreshes
- Works completely offline - no backend server needed

### ✅ Data Included
The following data is automatically persisted:
- Faculty members
- Classrooms and labs (with capacity)
- Divisions (class sections)
- Time slots (day, start time, end time)
- Scheduled lectures (complete timetable)

### ✅ Initial Demo Data
On first launch, the app automatically creates demo data including:
- 12 faculty members
- 7 divisions (A-G)
- 6 classrooms/labs
- 30 time slots (Monday-Friday, 6 slots per day)

## Data Management

### Export Data (Backup)
You can export all your data as a JSON file:
```javascript
import { downloadBackup } from './store/db';
downloadBackup(); // Downloads a JSON backup file
```

### Import Data (Restore)
To restore from a backup:
```javascript
import { importData } from './store/db';
const jsonString = '...'; // Your backup JSON
importData(jsonString);
```

### Clear All Data
To reset the application:
```javascript
import { clearAllData } from './store/db';
clearAllData(); // Clears all data and reloads
```

## Important Notes

### Browser-Specific Storage
- Data is stored **per browser** and **per domain**
- If you clear browser data/cache, the timetable data will be lost
- Data is NOT shared between different browsers or devices
- Incognito/Private mode data is cleared when the session ends

### Data Limits
- localStorage typically has a 5-10MB limit per domain
- This is more than sufficient for typical timetable data
- Thousands of lectures can be stored without issues

### Backup Recommendations
For production use, we recommend:
1. **Regular backups** - Export data weekly using the backup feature
2. **Multiple copies** - Keep backups in different locations
3. **Version control** - Name backups with dates
4. **Test restores** - Periodically test importing backups

## For Deployment

When deploying this application:

1. **No backend setup required** - The app works entirely in the browser
2. **Static hosting** - Can be hosted on any static file server (Netlify, Vercel, GitHub Pages, etc.)
3. **User data** - Each user's browser stores their own data independently
4. **Multi-user setup** - For shared timetables, consider adding a backend API

## Troubleshooting

### Data Not Persisting?
- Check if localStorage is enabled in your browser
- Ensure you're not in incognito/private mode
- Check browser console for errors
- Verify localStorage quota hasn't been exceeded

### Lost Data?
- Check if browser data was cleared
- Look for backup files you may have exported
- Re-seed demo data by clearing localStorage and refreshing

### Data Corruption?
- Export current data if possible
- Clear all data using `clearAllData()`
- Import from a known good backup
- Or let the app re-seed with demo data

## Technical Details

### Storage Keys
The app uses these localStorage keys:
- `tts_faculty` - Faculty members
- `tts_divisions` - Class divisions
- `tts_classrooms` - Classrooms and labs
- `tts_timeslots` - Time slots
- `tts_lectures` - Scheduled lectures
- `tts_seeded_v4` - Seed data version flag

### Data Format
All data is stored as JSON strings in localStorage. Example:
```json
{
  "faculty": [
    { "id": "abc123", "name": "Prof. John Doe" }
  ],
  "lectures": [
    {
      "id": "xyz789",
      "facultyId": "abc123",
      "divisionId": "div1",
      "classroomId": "room1",
      "timeslotId": "slot1",
      "subject": "Mathematics"
    }
  ]
}
```

## Future Enhancements

Consider these improvements for production:
- Backend API for multi-user access
- Database storage (PostgreSQL, MongoDB, etc.)
- Real-time synchronization
- User authentication and authorization
- Audit logs and change history
- Automated backups to cloud storage
