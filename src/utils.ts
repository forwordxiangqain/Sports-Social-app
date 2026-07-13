// Haversine formula to calculate distance between two coordinates in km
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

// Format date to: MM-DD 周X HH:mm
export function formatMatchDate(dateStr: string): string {
  try {
    // Standard format: YYYY-MM-DD HH:mm
    const cleaned = dateStr.replace(' ', 'T');
    const date = new Date(cleaned);
    if (isNaN(date.getTime())) return dateStr;

    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    
    const dayOfWeekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const dayOfWeek = dayOfWeekNames[date.getDay()];
    
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    
    return `${mm}-${dd} ${dayOfWeek} ${hh}:${min}`;
  } catch (e) {
    return dateStr;
  }
}

// Get day of date relative to today: 'today', 'tomorrow', 'weekend', '7days', or 'other'
export function getMatchDayCategory(dateStr: string): string {
  try {
    const cleaned = dateStr.replace(' ', 'T');
    const matchDate = new Date(cleaned);
    if (isNaN(matchDate.getTime())) return 'other';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);

    const matchDay = new Date(matchDate);
    matchDay.setHours(0, 0, 0, 0);

    if (matchDay.getTime() === today.getTime()) {
      return 'today';
    } else if (matchDay.getTime() === tomorrow.getTime()) {
      return 'tomorrow';
    }

    // Check if it is this weekend (Saturday or Sunday within next 7 days)
    const day = matchDate.getDay();
    const isWeekend = day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
    const isWithin7Days = matchDay.getTime() >= today.getTime() && matchDay.getTime() <= sevenDaysLater.getTime();

    if (isWeekend && isWithin7Days) {
      return 'weekend';
    }

    if (isWithin7Days) {
      return '7days';
    }

    return 'other';
  } catch (e) {
    return 'other';
  }
}
