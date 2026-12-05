export function nearbyListings(item, listings) {
  const [latitude, longitude] = item.coordinates;
  const longitudeScale = Math.cos(latitude * Math.PI / 180);
  const distanceSquared = ({ coordinates: [lat, lng] }) =>
    (lat - latitude) ** 2 + ((lng - longitude) * longitudeScale) ** 2;

  return listings
    .filter(({ id }) => id !== item.id)
    .sort((left, right) => distanceSquared(left) - distanceSquared(right))
    .slice(0, 4);
}
