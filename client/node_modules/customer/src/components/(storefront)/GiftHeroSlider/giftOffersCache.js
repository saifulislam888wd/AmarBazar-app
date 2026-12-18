import { giftAPI } from '../../../services/apiService';

let giftsCache;
let giftsRequest;

export function loadGiftOffers() {
  if (giftsCache) return Promise.resolve(giftsCache);
  if (!giftsRequest) {
    giftsRequest = giftAPI.getAll()
      .then(({ data }) => {
        giftsCache = data || [];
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
}
