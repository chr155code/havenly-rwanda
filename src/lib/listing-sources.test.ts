import { test } from "node:test";
import assert from "node:assert/strict";
import { coveredBySavedChecker, mergeListings, sourceOf } from "./listing-sources";
import { parseHomeRwanda, parseZiinga, parseTerra, parseNextline, parseQuickHomes } from "./partner-listings.server";

test("each requested website is identified from its own advert URL", () => {
  assert.equal(sourceOf("https://www.houseinrwanda.com/property/rent/house/home")?.name, "House in Rwanda");
  assert.equal(sourceOf("https://www.ziinga.rw/property/home")?.name, "Ziinga");
  assert.equal(sourceOf("https://www.homerwanda.com/property/home/")?.name, "Home Rwanda");
  assert.equal(sourceOf("https://marketplace.terra.rw/buy/homes/52")?.name, "Terra");
  assert.equal(sourceOf("https://www.terra.rw/")?.name, "Terra");
  assert.equal(sourceOf("https://www.nextlinehomes.com/properties/21")?.name, "Nextline Homes");
  assert.equal(sourceOf("https://www.quick.rw/property/home/")?.name, "Quick Homes Rwanda");
  assert.equal(sourceOf("https://www.nextlinehomes.com.evil.example/properties/21"), null);
  assert.equal(sourceOf("https://www.quick.rw.evil.example/property/home/"), null);
  assert.equal(sourceOf("https://marketplace.terra.rw.evil.example/buy/homes/52"), null);
  assert.equal(sourceOf("https://www.ziinga.rw.evil.example/property/home"), null);
});

test("adverts from different websites remain distinct even with the same slug", () => {
  const hir = { id: "home", url: "https://www.houseinrwanda.com/property/rent/house/home" };
  const ziinga = { id: "ziinga:home", url: "https://www.ziinga.rw/property/home" };
  assert.deepEqual(mergeListings([hir, ziinga], [hir]), [hir, ziinga]);
});

test("Ziinga catalogue retains original links, prices, type, bedrooms and district", () => {
  const catalogue = { items: [{ path: "/property/home", title: "4-bedroom apartment to rent in Kimironko", rent: true, type: "apartment", price: 2980000, location: "Kimironko, Gasabo" }, { path: "https://evil.example/property/home", title: "Other", rent: false }] };
  const listings = parseZiinga(`<script type="application/json" id="property-catalogue">${JSON.stringify(catalogue)}</script>`);
  assert.equal(listings.length, 1);
  assert.equal(listings[0]?.url, "https://www.ziinga.rw/property/home");
  assert.equal(listings[0]?.priceValue, 2980000);
  assert.equal(listings[0]?.transaction, "rent");
  assert.equal(listings[0]?.type, "apartment");
  assert.equal(listings[0]?.bedrooms, 4);
  assert.equal(listings[0]?.city, "Gasabo");
});

test("Home Rwanda cards retain the displayed currency, original link and bedroom count", () => {
  const card = `<div class="item-listing-wrap"><a href="https://www.homerwanda.com/status/for-rent/">For Rent</a><h2 class="item-title"><a href="https://www.homerwanda.com/property/home/">2 Bedroom Apartment For Rent</a></h2><li class="item-price">FRw800,000</li><address class="item-address">Remera, Kigali</address><li class="h-beds"><span class="hz-figure">2</span></li></div>`;
  const listings = parseHomeRwanda(card + card);
  assert.equal(listings.length, 1);
  assert.equal(listings[0]?.url, "https://www.homerwanda.com/property/home/");
  assert.equal(listings[0]?.priceValue, 800000);
  assert.equal(listings[0]?.currency, "RWF");
  assert.equal(listings[0]?.bedrooms, 2);
  assert.equal(listings[0]?.type, "apartment");
  assert.equal(listings[0]?.transaction, "rent");
});

test("partner properties cannot be marked taken by a checker that only reads House in Rwanda", () => {
  assert.equal(coveredBySavedChecker("https://www.ziinga.rw/property/home"), false);
  assert.equal(coveredBySavedChecker("https://www.homerwanda.com/property/home/"), false);
  assert.equal(coveredBySavedChecker("https://marketplace.terra.rw/buy/homes/52"), false);
  assert.equal(coveredBySavedChecker("https://www.nextlinehomes.com/properties/21"), false);
  assert.equal(coveredBySavedChecker("https://www.quick.rw/property/home/"), false);
  assert.equal(coveredBySavedChecker("https://www.houseinrwanda.com/property/rent/house/home"), true);
});

test("Terra retains original links, prices, bedrooms and districts without duplicate or outside adverts", () => {
  const card = `<article class="tu-card" data-kind="house" data-condition="for_sale" data-price="165000000" data-beds="4"><a href="https://marketplace.terra.rw/buy/homes/52" class="tu-card-body"><div class="tu-card-price">165,000,000<small>RWF</small></div><h3 class="tu-card-title">MORDERN HOUSE FOR SALE IN KANOMBE</h3><div class="tu-card-loc">Kanombe, Kicukiro</div><div class="tu-card-meta"><span>4 bd</span><span>3 ba</span></div></a></article>`;
  const listings = parseTerra(card + card + card.replaceAll("https://marketplace.terra.rw", "https://evil.example"));
  assert.equal(listings.length, 1);
  assert.equal(listings[0]?.url, "https://marketplace.terra.rw/buy/homes/52");
  assert.equal(listings[0]?.id, "terra:buy:homes:52");
  assert.equal(listings[0]?.priceValue, 165000000);
  assert.equal(listings[0]?.currency, "RWF");
  assert.equal(listings[0]?.city, "Kicukiro");
  assert.equal(listings[0]?.bedrooms, 4);
  assert.equal(listings[0]?.bathrooms, 3);
  assert.equal(listings[0]?.type, "house");
  assert.equal(listings[0]?.transaction, "sale");
  const rental = parseTerra(card.replace('data-condition="for_sale"', 'data-condition="for_rent"').replace('data-kind="house"','data-kind="land"'));
  assert.equal(rental[0]?.transaction, "rent");
  assert.equal(rental[0]?.type, "land");
});

test("Nextline keeps original links, currency, requirements and only available active adverts", () => {
  const row = { id: 21, title: "Furnished house for Rent", property_type: "house", listing_type: "rent", status: "active", availability_status: "available", deleted_at: null, price: 1300, currency: "USD", bedrooms: 4, bathrooms: 3, street_address: "Kagarama, Kicukiro, Kigali", primary_image: { url: "https://example.com/house.jpg" } };
  const listings = parseNextline({ items: [row, { ...row, status: "draft" }, { ...row, availability_status: "taken" }, { ...row, id: "https://evil.example" }, { ...row, deleted_at: "2026-12-18" }] });
  assert.equal(listings.length, 1);
  assert.equal(listings[0]?.url, "https://www.nextlinehomes.com/properties/21");
  assert.equal(listings[0]?.priceValue, 1300);
  assert.equal(listings[0]?.currency, "USD");
  assert.equal(listings[0]?.transaction, "rent");
  assert.equal(listings[0]?.type, "house");
  assert.equal(listings[0]?.bedrooms, 4);
  assert.equal(listings[0]?.bathrooms, 3);
  assert.equal(listings[0]?.city, "Kicukiro");
  assert.equal(listings[0]?.image, row.primary_image.url);
  assert.deepEqual(parseNextline({ items: "invalid" }), []);
});

test("Quick Homes keeps original links and search requirements, rejecting duplicate and outside links", () => {
  const card = `<article class="qinv-card"><a class="qinv-card-media"><img src="https://example.com/home.jpg"><span class="qinv-status qinv-status-sale">For sale</span></a><div class="qinv-card-type">Home</div><h3><a href="https://www.quick.rw/property/home/">4 Bedroom House for Sale</a></h3><p class="qinv-location">Kicukiro · Kigali</p><p class="qinv-price">195,000,000 RWF · Negotiable</p><ul><li>4 beds</li><li>3 baths</li></ul></article>`;
  const listings = parseQuickHomes(card + card + card.replace("https://www.quick.rw/property/home/", "https://evil.example/property/home/"));
  assert.equal(listings.length, 1);
  assert.equal(listings[0]?.url, "https://www.quick.rw/property/home/");
  assert.equal(listings[0]?.priceValue, 195000000);
  assert.equal(listings[0]?.currency, "RWF");
  assert.equal(listings[0]?.bedrooms, 4);
  assert.equal(listings[0]?.bathrooms, 3);
  assert.equal(listings[0]?.city, "Kicukiro");
  assert.equal(listings[0]?.type, "house");
  const land = parseQuickHomes(card.replace('qinv-status-sale', 'qinv-status-rent').replace('>Home</div>', '>Land</div>'));
  assert.equal(land[0]?.transaction, "rent");
  assert.equal(land[0]?.type, "land");
});