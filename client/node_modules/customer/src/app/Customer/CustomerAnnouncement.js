import { useEffect, useState } from 'react';
import { customerAnnouncementAPI } from '../../services/apiService';

export default function CustomerAnnouncement() {
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    let isCurrent = true;
    customerAnnouncementAPI.getActive()
      .then(({ data }) => {
        if (isCurrent) setAnnouncement(data.data?.announcement?.trim() || '');
      })
      .catch((error) => {
        console.error('Customer announcement could not be loaded:', error);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  if (!announcement) return null;

  return (
    <aside
      role="status"
      className="mb-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-center text-sm font-medium text-orange-900"
    >
      {announcement}
    </aside>
  );
}
