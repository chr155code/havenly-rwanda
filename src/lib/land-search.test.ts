import { test } from "node:test";
import assert from "node:assert/strict";
import { filterListings, purchaseOnlyLand, type Listing } from "./listings";

const advert = (id: string, type: string, transaction: string): Listing => ({
  id, type, transaction, title: id, url: `https://example.com/${id}`, price: null,
  priceValue: 50000000, currency: "RWF", location: "Kigali", bedrooms: null,
  bathrooms: null, image: null, city: "Kigali", area: "",
});
const source = [advert("land-buy", "land", "sale"), advert("land-rent", "land", "rent"), advert("house-rent", "house", "rent")];

test("selecting land changes rent to buy and clears rental budget limits", () => {
  assert.deepEqual(purchaseOnlyLand({ type: "land", deal: "rent", max: 500000 }), { type: "land", deal: "sale", min: undefined, max: undefined });
  assert.deepEqual(purchaseOnlyLand({ type: "land", deal: "sale", max: 100000000 }), { type: "land", deal: "sale", max: 100000000 });
});

test("land searches return only land for sale even from an old rental search link", () => {
  assert.deepEqual(filterListings({ type: "land", deal: "rent", max: 500000 }, source).map((item) => item.id), ["land-buy"]);
  assert.deepEqual(filterListings({ type: "land" }, source).map((item) => item.id), ["land-buy"]);
});

test("rental searches exclude land but keep houses available to rent", () => {
  assert.deepEqual(filterListings({ deal: "rent" }, source).map((item) => item.id), ["house-rent"]);
  assert.deepEqual(filterListings({}, source).map((item) => item.id), ["land-buy", "house-rent"]);
});