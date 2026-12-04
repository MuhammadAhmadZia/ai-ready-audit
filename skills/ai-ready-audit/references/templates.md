# Templates

Replace everything in angle brackets. Remove fields you cannot fill truthfully.

## robots.txt (allow AI search, choose on training)

```
User-agent: *
Allow: /
Disallow: /cart
Disallow: /checkout
Disallow: /account

# AI search and browsing: allow so the store can be cited
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
Allow: /
Disallow: /cart
Disallow: /checkout
Disallow: /account

# AI training: uncomment to opt out (does not affect AI search)
# User-agent: GPTBot
# User-agent: ClaudeBot
# User-agent: Google-Extended
# User-agent: Applebot-Extended
# User-agent: CCBot
# Disallow: /

Sitemap: https://<domain>/sitemap.xml
```

A bot that has its own group ignores the `*` group, so repeat important Disallow lines inside each group.

## llms.txt

```markdown
# <Store name>

> <One sentence: what you sell, who for, where you ship.>

<Two or three sentences with the facts an AI answer would need: founded, location, price range, what makes you different.>

## Shop
- [<Category>](https://<domain>/<path>): <what is in it>
- [<Best seller>](https://<domain>/<path>): <one line>

## Customer info
- [Shipping](https://<domain>/shipping): <regions, typical delivery time>
- [Returns](https://<domain>/returns): <window and conditions>
- [Contact](https://<domain>/contact)

## About
- [About us](https://<domain>/about)
```

## Organization / OnlineStore (home page)

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "name": "<Store name>",
  "url": "https://<domain>/",
  "logo": "https://<domain>/logo.png",
  "description": "<One sentence>",
  "sameAs": [
    "https://www.instagram.com/<handle>",
    "https://www.linkedin.com/company/<handle>"
  ],
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "customer service",
    "email": "<email>"
  }
}
</script>
```

Use `"@type": "Person"` with `jobTitle`, `worksFor` and `sameAs` for a personal brand site.

## Product (product pages)

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "<Product name>",
  "image": ["https://<domain>/images/<file>.jpg"],
  "description": "<Same description shown on the page>",
  "sku": "<SKU>",
  "gtin13": "<barcode if you have one>",
  "brand": { "@type": "Brand", "name": "<Brand>" },
  "offers": {
    "@type": "Offer",
    "url": "https://<domain>/products/<slug>",
    "price": "<29.99>",
    "priceCurrency": "<USD or PKR>",
    "availability": "https://schema.org/InStock",
    "itemCondition": "https://schema.org/NewCondition",
    "shippingDetails": {
      "@type": "OfferShippingDetails",
      "shippingDestination": { "@type": "DefinedRegion", "addressCountry": "<PK>" },
      "deliveryTime": {
        "@type": "ShippingDeliveryTime",
        "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": 1, "unitCode": "DAY" },
        "transitTime": { "@type": "QuantitativeValue", "minValue": 2, "maxValue": 5, "unitCode": "DAY" }
      }
    },
    "hasMerchantReturnPolicy": {
      "@type": "MerchantReturnPolicy",
      "applicableCountry": "<PK>",
      "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
      "merchantReturnDays": 7
    }
  }
}
</script>
```

Only add `aggregateRating` or `review` when the page shows those real reviews.

## FAQPage

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    { "@type": "Question", "name": "<Question shown on page>", "acceptedAnswer": { "@type": "Answer", "text": "<Answer shown on page>" } }
  ]
}
</script>
```
