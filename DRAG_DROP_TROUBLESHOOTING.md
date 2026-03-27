# Drag & Drop Troubleshooting Guide

## How to Test Drag & Drop (Copy Mode)

### 1. Make Sure You're Logged in as Admin
- The drag-and-drop feature only works for **Admin** users
- Students and Faculty have read-only access
- When you log in, select "Admin" as your role

### 2. Visual Indicators
When drag-and-drop is enabled (Admin view), you should see:
- A **grab cursor** (hand icon) when hovering over lecture cards
- A **copy cursor** (plus sign) when actively dragging
- A **grip icon** (⋮⋮) appears on the left side of cards when hovering
- An info banner at the top saying "Drag & Drop to Copy"

### 3. How to Drag & Drop (Copy Mode)
1. Click and hold on any lecture card
2. Drag it to a different time slot (different day or time)
3. The target slot will highlight with a blue border
4. Release to drop - **a COPY will be created in the new slot**
5. **The original lecture remains in its original position**

**This is COPY mode, not MOVE mode!** The lecture will exist in both places after dropping.

### 4. Debugging Steps

Open your browser's Developer Console (F12) and check for these messages:

- **"Drag started: [lecture-id]"** - Confirms drag has begun
- **"Drop triggered: {day, timeRange, draggedLecture}"** - Confirms drop event fired
- **"Creating lecture copy: {from, to}"** - Confirms a copy is being created
- **"Lecture copied successfully"** - Confirms the copy was created
- **"Drag ended"** - Confirms drag operation completed

### 5. Common Issues

**Issue: Can't drag at all**
- ✅ Verify you're logged in as Admin (not Student or Faculty)
- ✅ Check if the cursor changes to a grab hand when hovering
- ✅ Make sure you have lectures scheduled in the timetable

**Issue: Can drag but can't drop**
- ✅ Check browser console for error messages
- ✅ Ensure the target time slot exists in your timeslot configuration
- ✅ Verify you're not dropping on the same slot

**Issue: "This time slot is already occupied" error**
- ✅ This is expected - you can't have two lectures for the same division at the same time
- ✅ Try dropping in an empty slot or a different division's slot

### 6. Browser Compatibility
Drag & Drop works in all modern browsers:
- ✅ Chrome/Edge (recommended)
- ✅ Firefox
- ✅ Safari

### 7. Test Checklist
- [ ] Logged in as Admin
- [ ] Can see "Drag & Drop Enabled" banner
- [ ] Cursor changes to grab hand on hover
- [ ] Grip icon appears on lecture cards
- [ ] Can click and hold to start dragging
- [ ] Target slots highlight in blue
- [ ] Can drop and lecture moves successfully
- [ ] Console shows debug messages

## Need More Help?
If drag-and-drop still doesn't work after checking all the above:
1. Open browser console (F12)
2. Try to drag a lecture
3. Share any error messages you see
