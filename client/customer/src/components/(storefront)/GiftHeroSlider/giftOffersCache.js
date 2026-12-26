import { giftAPI } from '../../../services/apiService';

let giftsCache;
let giftsRequest;
const GIFTS_STORAGE_KEY = 'amarBazarGiftOfferSnapshot';

const readGiftSnapshot = () => {
  try {
    const persisted = JSON.parse(localStorage.getItem(GIFTS_STORAGE_KEY));
    if (Array.isArray(persisted?.gifts)) return persisted.gifts;
  } catch {
    // Static fallback remains available below.
  }
  return [];
};

const saveGiftSnapshot = (gifts) => {
  try {
    localStorage.setItem(GIFTS_STORAGE_KEY, JSON.stringify({
      exportedAt: Date.now(),
      gifts,
    }));
  } catch {
    // The in-memory gift cache still works.
  }
};

export function loadGiftOffers() {
  if (giftsCache) return Promise.resolve(giftsCache);
  if (!giftsRequest) {
    giftsCache = readGiftSnapshot();
    giftsRequest = giftAPI.getStaticSnapshot()
      .then(({ data }) => {
        if (Array.isArray(data)) {
          giftsCache = data;
          saveGiftSnapshot(data);
        }
        return giftsCache;
      })
      .catch(async () => {
        try {
          const { data } = await giftAPI.getAll();
          giftsCache = data || [];
          saveGiftSnapshot(giftsCache);
        } catch {
          giftsCache = readGiftSnapshot();
        }
        return giftsCache;
      })
      .finally(() => { giftsRequest = null; });
  }
  return giftsRequest;
}

export function cacheGiftOffer(gift) {
  if (!gift) return;
  const gifts = giftsCache || [];
  const index = gifts.findIndex((item) => item._id === gift._id);
  giftsCache = index < 0
    ? [...gifts, gift]
    : gifts.map((item, itemIndex) => itemIndex === index ? gift : item);
  saveGiftSnapshot(giftsCache);
}
