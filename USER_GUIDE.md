# Timetable Scheduler - User Guide

## 🎯 Overview

This is a complete timetable scheduling system with automatic data persistence. All your data is saved automatically to your browser - no backend setup required!

## 🔐 Login Credentials

### Admin Access (Full Control)
- **Username:** `admin`
- **Password:** `admin`
- **Access:** Full control - can add, edit, delete everything

### Student Access (Read-Only)
- **Username:** `student`
- **Password:** `student`
- **Access:** View-only - can see timetables, faculty, and classroom info

## 📊 Admin Features

### 1. Dashboard
- View system statistics (faculty count, rooms, divisions, lectures)
- See recent lectures
- Monitor slot utilization
- **Data Management:**
  - Download backup (exports all data as JSON)
  - Import backup (restore from JSON file)
  - Clear all data (reset system)

### 2. Faculty Management
- Add new faculty members
- View all faculty
- Delete faculty (if not assigned to lectures)
- **Auto-saved:** Every change is instantly saved

### 3. Classroom Management
- Add classrooms and labs with capacity
- View all rooms
- Delete rooms (if not in use)
- **Auto-saved:** Changes persist immediately

### 4. Division Management
- Add class divisions (A, B, C, etc.)
- View all divisions
- Delete divisions (if no lectures scheduled)
- **Auto-saved:** Instant persistence

### 5. Time Slots Configuration
- Add time slots with:
  - Day (Monday-Friday)
  - Start time
  - End time
- View all time slots
- Delete unused slots
- **Auto-saved:** No manual save needed

### 6. Schedule Lecture
- Select faculty, division, classroom, and time slot
- Enter subject name
- **Conflict Detection:**
  - Checks if faculty is already teaching
  - Checks if classroom is occupied
  - Checks if division has another lecture
  - Suggests free slots if conflicts found
- **Auto-saved:** Lecture saved immediately on success

### 7. Timetable View
- See complete weekly schedule grid
- Filter by division or faculty
- Color-coded subjects
- View faculty and classroom for each lecture
- Delete lectures (admin only)
- **Auto-saved:** Deletions persist instantly

## 👨‍🎓 Student Features

### Read-Only Timetable Access
- View complete timetable
- Filter by division to see specific class schedule
- Filter by faculty to see teacher's schedule
- See statistics:
  - Number of faculty teaching
  - Number of classrooms used
  - Number of subjects
- View subject legend with color coding
- **Cannot modify anything** - read-only access

## 💾 Data Persistence

### How It Works
- **Automatic Saving:** All data is saved to browser localStorage instantly
- **No Backend Required:** Works completely offline
- **Persistent:** Data survives page refresh and browser restart
- **Per Browser:** Data is specific to each browser

### What Gets Saved
✅ Faculty members
✅ Classrooms and labs
✅ Divisions
✅ Time slots
✅ Scheduled lectures
✅ All changes and deletions

### Important Notes
⚠️ **Browser-Specific:** Data is stored in your browser only
⚠️ **Clear Data Warning:** Clearing browser data will delete timetable data
⚠️ **Incognito Mode:** Data is lost when incognito session ends
⚠️ **Different Browsers:** Data is NOT shared between browsers

## 📥 Backup & Restore

### Creating Backups
1. Login as admin
2. Go to Dashboard
3. Click "Download Backup"
4. Save the JSON file to a safe location
5. **Recommended:** Create weekly backups

### Restoring from Backup
1. Login as admin
2. Go to Dashboard
3. Click "Import Backup"
4. Select your backup JSON file
5. Confirm import
6. Page will reload with restored data

### Clearing All Data
1. Login as admin
2. Go to Dashboard
3. Click "Clear All Data"
4. Confirm the action
5. All data will be deleted and page reloads
6. Demo data will be re-seeded

## 🚀 Getting Started

### First Time Setup
1. Launch the application
2. Login with admin credentials
3. Demo data is automatically loaded:
   - 12 faculty members
   - 7 divisions (A-G)
   - 6 classrooms/labs
   - 30 time slots (Mon-Fri, 6 slots/day)

### Adding Your Data
1. **Add Faculty:** Go to Faculty page, add your teachers
2. **Add Classrooms:** Go to Classrooms page, add rooms with capacity
3. **Add Divisions:** Go to Divisions page, add your class sections
4. **Add Time Slots:** Go to Time Slots page, configure your schedule
5. **Schedule Lectures:** Go to Schedule page, assign lectures
6. **View Timetable:** Go to Timetable page to see the complete grid

### Scheduling Workflow
1. Ensure faculty, classrooms, divisions, and time slots are configured
2. Go to Schedule page
3. Select:
   - Faculty member
   - Division (class section)
   - Classroom/Lab
   - Time slot
   - Subject name
4. Click "Schedule Lecture"
5. System checks for conflicts:
   - ✅ No conflicts → Lecture scheduled
   - ❌ Conflicts found → Shows conflicts and suggests free slots
6. View scheduled lecture in Timetable page

## 🔍 Conflict Detection

The system automatically prevents:
- **Faculty Double-Booking:** Same teacher in two places at once
- **Classroom Conflicts:** Same room assigned to multiple lectures
- **Division Conflicts:** Same class having two lectures simultaneously

When conflicts are detected:
- Clear error messages shown
- List of specific conflicts displayed
- Free time slots suggested
- No data is saved until conflicts are resolved

## 📱 Responsive Design

- **Desktop:** Full sidebar navigation, wide timetable grid
- **Tablet:** Collapsible sidebar, optimized layout
- **Mobile:** Hamburger menu, scrollable timetable

## 🎨 Features

### Visual Enhancements
- Color-coded subjects in timetable
- Gradient backgrounds and cards
- Smooth animations
- Hover effects
- Modern UI design

### User Experience
- Instant feedback on actions
- Clear error messages
- Confirmation dialogs for deletions
- Loading states
- Empty state messages

## 🛠️ Troubleshooting

### Data Not Saving?
- Check if localStorage is enabled
- Ensure not in incognito/private mode
- Check browser console for errors
- Try a different browser

### Lost Data?
- Check if browser data was cleared
- Look for backup files
- Re-seed demo data by clearing all data

### Conflicts Not Detected?
- Ensure all entities (faculty, classroom, division, timeslot) exist
- Check if IDs are valid
- Try refreshing the page

### Import Failed?
- Verify JSON file format is correct
- Ensure file is not corrupted
- Check file was exported from this app

## 📞 Support

For issues or questions:
1. Check this user guide
2. Review DATA_PERSISTENCE.md for technical details
3. Check browser console for error messages
4. Ensure you're using a modern browser (Chrome, Firefox, Safari, Edge)

## 🔄 Updates

When updating the application:
1. **Always backup your data first**
2. Clear browser cache if needed
3. Import your backup after update
4. Verify all data is intact

## ✨ Best Practices

1. **Regular Backups:** Download weekly backups
2. **Test Restores:** Periodically test importing backups
3. **Multiple Copies:** Keep backups in different locations
4. **Descriptive Names:** Name backups with dates
5. **Verify Data:** Check timetable after major changes
6. **Student Access:** Share student credentials for read-only access
7. **Admin Security:** Keep admin credentials secure

## 🎓 Tips for Efficient Scheduling

1. **Plan Ahead:** Set up all faculty, rooms, and divisions first
2. **Time Slots:** Create all time slots before scheduling
3. **Batch Scheduling:** Schedule by division or faculty for efficiency
4. **Use Filters:** Filter timetable view to focus on specific divisions
5. **Check Conflicts:** Review suggested free slots when conflicts occur
6. **Regular Reviews:** Periodically review timetable for optimization
7. **Backup Before Changes:** Download backup before major schedule changes

---

**Version:** 1.0  
**Last Updated:** 2026  
**License:** MIT
