const fs = require('fs');
const path = require('path');

const CSV_PATH = path.join(__dirname, 'usage_history.csv');

if (!fs.existsSync(CSV_PATH)) {
  const headers = 'date,bytes_downloaded,bytes_uploaded,total_bytes,week_num,month_num\n';
  fs.writeFileSync(CSV_PATH, headers, 'utf8');
}

const csvEngine = {
  saveEntry: (dateIn, scrapedRawBytes) => {
    const dateStr = String(dateIn).split(',')[0].trim();
    const dateObj = new Date(dateStr + "T00:00:00");
    const currentMonthKey = dateStr.substring(0, 7); // "YYYY-MM"
    
    const startOfYear = new Date(dateObj.getFullYear(), 0, 1);
    const pastDaysOfYear = (dateObj - startOfYear) / 86400000;
    const weekNum = String(Math.floor((pastDaysOfYear + startOfYear.getDay() + 1) / 7)).padStart(2, '0');
    const monthNum = String(dateObj.getMonth() + 1).padStart(2, '0');

    let fileLines = fs.readFileSync(CSV_PATH, 'utf8').split('\n').filter(line => line.trim() !== '');
    const headers = fileLines.shift();

    // Parse existing rows sorted chronologically to detect same-day or mid-month resets
    const existingRows = fileLines.map(line => {
      const cols = line.split(',');
      return {
        date: String(cols[0]).trim(),
        raw_bytes: parseInt(cols[1] || '0', 10),
        offset_bytes: parseInt(cols[2] || '0', 10),
        total_bytes: parseInt(cols[3] || '0', 10)
      };
    }).sort((a, b) => a.date.localeCompare(b.date));

    // Find today's existing row or the latest previous row in the same month
    const todayExisting = existingRows.find(r => r.date === dateStr);
    const prevSameMonth = [...existingRows]
      .reverse()
      .find(r => r.date < dateStr && r.date.startsWith(currentMonthKey));

    let effectiveOffset = 0;

    if (todayExisting) {
      // Carry forward any offset already accumulated today
      effectiveOffset = todayExisting.offset_bytes;
      // If the router counter dropped since earlier today, lock in today's previous raw reading as offset
      if (scrapedRawBytes < todayExisting.raw_bytes) {
        effectiveOffset += todayExisting.raw_bytes;
        console.log(`⚠️ Same-day router reset detected! Locking offset: ${effectiveOffset} bytes`);
      }
    } else if (prevSameMonth) {
      // Carry forward any offset already accumulated earlier this month
      effectiveOffset = prevSameMonth.offset_bytes;
      // If the router counter dropped since yesterday, lock in yesterday's raw reading as offset
      if (scrapedRawBytes < prevSameMonth.raw_bytes) {
        effectiveOffset += prevSameMonth.raw_bytes;
        console.log(`⚠️ Mid-month router reset detected! Locking offset: ${effectiveOffset} bytes`);
      }
    }

    const effectiveTotalBytes = scrapedRawBytes + effectiveOffset;

    // Remove old entry for today and write updated entry
    // Stores: date, raw_router_bytes, locked_reset_offset_bytes, effective_total_bytes, week_num, month_num
    fileLines = fileLines.filter(line => line.split(',')[0].trim() !== dateStr);
    const newRow = `${dateStr},${scrapedRawBytes},${effectiveOffset},${effectiveTotalBytes},${weekNum},${monthNum}`;
    fileLines.push(newRow);
    fileLines.sort((a, b) => b.split(',')[0].localeCompare(a.split(',')[0]));

    fs.writeFileSync(CSV_PATH, [headers, ...fileLines].join('\n') + '\n', 'utf8');
  },

  readAll: () => {
    if (!fs.existsSync(CSV_PATH)) return [];
    const fileLines = fs.readFileSync(CSV_PATH, 'utf8').split('\n').filter(line => line.trim() !== '');
    fileLines.shift();

    return fileLines.map(line => {
      const columns = line.split(',');
      return {
        date: String(columns[0]).trim(),
        bytes_downloaded: parseInt(columns[1] || '0', 10),
        bytes_uploaded: parseInt(columns[2] || '0', 10),
        total_bytes: parseInt(columns[3] || '0', 10),
        week_num: String(columns[4] || '00').trim(),
        month_num: String(columns[5] || '00').trim()
      };
    });
  }
};

module.exports = csvEngine;
