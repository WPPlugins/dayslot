=== Dayslot – Delivery Date, Time Slots & Local Pickup for WooCommerce ===
Contributors: creonix
Tags: delivery date, delivery time, time slots, local pickup, pickup date
Requires at least: 6.2
Tested up to: 7.2
Requires PHP: 7.4
Requires Plugins: woocommerce
Stable tag: 1.5.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

WooCommerce delivery date and time slot picker with local pickup: limits per slot, Sunday and holiday prices, and a delivery calendar.

== Description ==

**Dayslot is a free WooCommerce delivery date and time slot plugin.** Customers choose delivery or local pickup, the delivery date and a time slot right at checkout — and you never take more orders than you can deliver.

It is made for shops that deliver on a chosen day and at a chosen time: florists, bakeries and cake shops, balloons and party decorations, gifts, catering and restaurants, groceries, furniture — anything you bring to the door or let customers collect. Same-day delivery, next-day delivery, delivery windows, an exact delivery time and night delivery all work out of the box.

At checkout the customer goes through three short steps — **how** (delivery or pickup), **which day**, **what time** — on a calendar made for phones. Busy days and full time slots can't be picked, the price of each option is shown before choosing, and the delivery price lands in the WooCommerce total as a normal shipping cost. You see every order on a delivery calendar and move it with drag & drop.

Right after activation a short setup wizard (about 5 minutes) asks for your days, times, prices and pickup address — and your checkout is ready.

Dayslot is made by a small balloon and party shop in Kraków for its own deliveries, so every feature comes from real orders, real couriers and real busy Saturdays.

= Delivery days and time slots =

* Time windows (8–10, 10–12 …), an exact time (every 15 minutes or any step you like) and a night window that runs past midnight
* Each kind of delivery shows its hours and an optional note ("the courier calls 15 minutes before")
* Switch each kind on or off for Monday–Saturday, Sundays and holidays — e.g. 2-hour windows on weekdays and 1-hour windows on Sundays
* Working days, days off, blocked dates and holidays (your own list; Polish public holidays can be added automatically)
* Minimum notice (e.g. "order at least 2 hours ahead") and how far ahead customers can book
* Limits per day and per time window; an exact time takes a place in the window it falls into, so you are never double-booked
* Booked times can be greyed out, hidden, or replaced by your message ("Already booked: 10:00–12:00. Please call us.")
* Block a whole day or a single time window with one click in the calendar
* Every order is checked on the server, one at a time, so two customers can't take the last place — also while one of them is still paying

= Prices =

* One clear price table: kind of delivery × day type (Monday–Saturday, Sunday, holiday)
* Every option shows its price at checkout; the price becomes the WooCommerce shipping cost
* Free delivery from an order value you choose — or always free — and the options that are free for the cart say "free"
* A small extra charge for small orders
* Price breakdown on the order, in e-mails and on the thank-you page

= Local pickup =

* A "Pickup" button with your address next to "Delivery"; the customer picks the pickup date (store pickup / click and collect)
* Pickup or delivery is saved on the order and shown in the calendar in its own colour

= Checkout =

* Works with the classic checkout and the WooCommerce Checkout block
* Placed automatically before or after the address, or exactly where you want with the "Delivery date & time" block, an Elementor widget or the `[dayslot_checkout_field]` shortcode
* Works inside checkout builders such as FunnelKit, CartFlows and Fluid Checkout
* Appearance tab with a live preview on a phone and a computer: colours, corners, sizes, cards or buttons, list, grid or drop-down and ready-made looks — or simply your theme's look
* "Match my checkout": the picker takes the colours, corners and font of your checkout (FunnelKit, CartFlows, Elementor…)
* Dates as a calendar or as a drop-down list of free dates
* The cart shows the chosen delivery date, or "Delivery possible from …" — also in side carts (FunnelKit Cart, the mini cart); optionally under the price on product pages (classic themes, block themes and Elementor Pro product templates) and anywhere with the `[dayslot_earliest]` shortcode
* "Add to calendar" (Google, Apple, Outlook) for your customers on the thank-you page, in My Account and in e-mails
* Keyboard friendly, screen-reader labels, large touch targets

= For you and your team =

* Delivery calendar in the admin: month, week and day views, order cards with phone, address, products and price
* Filters in the calendar: delivery or pickup, order status, product
* Drag an order to another day or time, with the option to e-mail the customer
* Change the date and time on any order
* The delivery details are also saved as plain custom fields on the order, so the WooCommerce mobile app shows them ("View custom fields")
* E-mails with the delivery date and time in the WooCommerce look
* Private calendar link (.ics) for Google Calendar, Apple Calendar or Outlook
* Setup wizard, a Quick start checklist and a Help page with answers
* Texts tab: change any text customers see, without code
* Modules tab: switch off what you don't need — it isn't loaded at all

= Fast and translated =

* About 9–10 KB of JavaScript and CSS (gzipped), loaded only on the checkout; nothing on your home, shop or product pages
* No jQuery UI, React or Moment on your shop
* Translated into Polish, German, French, Spanish, Italian, Portuguese (Brazil), Dutch, Czech, Ukrainian and Russian; follows your WordPress language
* HPOS (High-Performance Order Storage) compatible

= Dayslot Pro =

Dayslot is fully usable for free. If you need more, Dayslot Pro adds (14-day free trial, no card needed):

* Pickup times: the customer chooses the pickup hour; your own opening hours, limits and days off for pickup
* Several pickup points, each with its own hours, days off and limits; or branches in different cities, each with its own delivery hours
* Delivery zones for any city: a city border from the map, your own drawn area or a radius; outside the zone a price per km of road distance (with your own Google Maps Platform key)
* A delivery price calculator for customers on any page (`[dayslot_delivery_calculator]`): address and day → the price of every delivery option, with its own settings and texts
* A delivery cost calculator for phone orders in the admin, with the route on a map
* Flexible free delivery (e.g. free from 300 but the night always paid, not on Sundays), delivery price by order value and a minimum order for delivery (or delivery hidden below it)
* Special dates (Valentine's Day, Mother's Day…) with an extra price and their own limit
* "As soon as possible" delivery today and extra prices for same-day and next-day delivery
* Six e-mail designs with your colour and logo; your own subject, text and contents for every e-mail, with a preview and a test e-mail
* Extra checkout fields: text, list, checkbox, phone, time and photo upload, with conditions and prices
* Customers change the delivery date themselves in My Account, with your own note
* Reminder e-mails and a daily plan, order cut-off times and extra preparation days per product category
* Google Calendar sync in real time, your own calendar entries (orders by phone or social media) and calendar import
* Orders completed by themselves after delivery, a "your order is ready" e-mail and a review request
* The whole checkout and My Account styled to match, custom CSS and an availability calendar widget
* A phone app for you and your team (an icon on the home screen, no login): the orders of every day, week or month with products and pictures, call or navigate (Apple Maps, Google Maps, Waze), and your own messages by SMS, WhatsApp, Instagram or e-mail
* SMS reminders to customers sent by the site itself through your own SMSAPI or Twilio account — by hand or automatically, days or hours before the delivery ("The courier will be with you in 2 hours")
* "Remind me to write" on every order (1 hour before the delivery, the day before, your own buttons) and an evening reminder about tomorrow's customers who got no message yet
* New orders in the phone app: products, delivery price counted from the address, day and time, customer, notes, payment link
* Manage the shop from the phone app: move an order to a free date and time, change its status, add notes, close a day or a few hours ("No more orders for today"), see how full each day is, search by name, phone or number
* Roles for the phone app: owner, manager, courier (no prices), every right separately, an optional PIN and a history of changes
* The courier's day in the phone app: the route of all deliveries in Google Maps with one tap, "On the way", "Delivered", "Not there" — also without internet
* Notifications on the phone about new and cancelled orders and the plan of the day, and statistics for the owner
* A backup map (OpenStreetMap) when Google doesn't answer, and your own message when a delivery price can't be calculated

More about Pro: [creonix.pl](https://creonix.pl/)

= Documentation & support =

* The setup wizard and the Help page inside the plugin (Delivery calendar → Help) cover most questions.
* Questions and bug reports: the [support forum](https://wordpress.org/support/plugin/dayslot/) of this plugin.
* Source code: every JavaScript and CSS file is included as readable source next to its minified copy (`*.min.js` / `*.min.css`, made with terser and csso).

== Installation ==

1. In your WordPress admin go to **Plugins → Add New Plugin**, search for **Dayslot**, click **Install Now** and **Activate**. (Or upload the zip under Plugins → Add New Plugin → Upload Plugin.)
2. WooCommerce must be installed and active.
3. The setup wizard opens: working days and limits, delivery times and prices, pickup, placement and look. It takes about 5 minutes and every step can be skipped.
4. The "Delivery by date" shipping method is added to your shipping zones automatically. Place a test order and you will see it in **Delivery calendar → Calendar**.
5. Optionally, join Freemius for security and feature notices — you can skip this; the plugin works the same.

You can run the wizard again at any time (Delivery calendar → Setup wizard). The Quick start list at the top of the settings shows what is still missing.

== Frequently Asked Questions ==

= Does it work with the Checkout block and with the classic checkout? =

Yes, with both. On the Checkout block the date picker appears in the checkout form automatically; you can also place it with the "Delivery date & time" block.

= Does it work with Elementor, FunnelKit, CartFlows or Fluid Checkout? =

Yes. The picker finds its place in their checkout forms. With Elementor you can also drop the "Delivery date & time" widget exactly where you want it.

= How do the limits work? =

You set how many deliveries you accept per day and per time window. When a day or a window is full it can't be chosen any more. An order for an exact time (say 10:30) also takes a place in its window (10–12). Cancelled orders free their place automatically.

= Can I block holidays and days off? =

Yes: choose your working days, add single dates or a list of holidays, or block a day straight from the calendar. Polish public holidays can be added automatically; holidays can also have their own price.

= Can different days cost more? =

Yes. Each delivery option has a price for Monday–Saturday, for Sunday and for holidays.

= Can I keep my own shipping methods and prices? =

Yes. Switch off "Delivery price (own shipping method)" in Settings → Modules; customers then still choose the date and time, and your shipping methods set the price.

= Which languages are included? =

English, Polish, German, French, Spanish, Italian, Portuguese (Brazil), Dutch, Czech, Ukrainian and Russian. The plugin follows the language of your site; in Settings → Texts you can choose another language or change any text.

= Will it slow down my shop? =

No. Nothing from Dayslot loads on your home, shop or product pages. On the checkout it adds about 9–10 KB (gzipped) and one or two small database queries; availability is cached.

= Is it compatible with HPOS? =

Yes, with High-Performance Order Storage and with the older order storage.

= Does it work with caching plugins? =

Yes. The checkout is not cached by caching plugins, and the free times are loaded live. If you use page caching, make sure your checkout page is excluded (most caching plugins do this for WooCommerce automatically).

= What happens to my data if I delete the plugin? =

Nothing is deleted. Your settings stay in the database and the chosen dates and times stay saved on your orders, so reinstalling Dayslot brings everything back. While the plugin is removed, the delivery dates are simply not shown.

= Can I offer different time slots on Sundays or holidays? =

Yes. Every kind of delivery (time windows, an exact time, night) can be switched off for Monday–Saturday, Sundays or holidays, and each has its own price for those days. For example: 2-hour windows on weekdays, 1-hour windows only on Sundays.

= Can customers choose a pickup date? =

Yes. Next to "Delivery" the customer sees a "Pickup" button with your address and picks the day. Pickup times (the hour), several pickup points and their own opening hours are part of Dayslot Pro.

= Does it work for same-day and next-day delivery? =

Yes. Set the minimum notice in hours or days ("order at least 2 hours ahead"); times that are too soon can't be picked. Extra prices for same-day or next-day delivery and an "as soon as possible" option are in Dayslot Pro.

= Can I limit the number of orders per time slot? =

Yes: a limit per time window and per day. Full slots are greyed out, hidden or replaced by your own message.

= Does it work with the WooCommerce mobile app? =

Yes. The delivery date, time, method and address are saved as plain custom fields on the order, so the WooCommerce app shows them ("View custom fields"). Dayslot Pro also has its own phone app for managing deliveries.

= Can I send SMS or e-mail reminders to customers before the delivery? =

The free version sends the order e-mails with the delivery date and time. Dayslot Pro adds your own messages that go out automatically by e-mail or by SMS (through your own SMSAPI or Twilio account) a number of days or hours before the delivery, right after the order or after the delivery.

= Can customers change the date later? =

You can change it on any order in the admin or by dragging it in the calendar, with an e-mail to the customer. Letting customers change the date themselves in My Account is part of Dayslot Pro.

== Screenshots ==

1. The checkout on a phone: delivery or pickup, the day, then the time with its price.
2. The WooCommerce Checkout block on a computer: booked times show your message, the delivery price appears in the order summary.
3. The same steps in the classic checkout.
4. Delivery options and prices: time windows, exact time and night, prices per day type, each kind on or off for weekdays, Sundays and holidays.
5. The delivery calendar: a month with all deliveries and pickups.
6. A day in the calendar with the order card (customer, phone, address, products, price).
7. The setup wizard: ready in about 5 minutes.
8. The Appearance tab with a live preview of the picker.
9. An order in the admin with the delivery date, time and price breakdown.
10. The order e-mail to the customer with the delivery date and time.

== Changelog ==

= 1.5.1 =
* Pro: Phone app — message templates can go out automatically a number of hours before the delivery time (e.g. "The courier will be with you in 2 hours"), on time to the minute.
* Pro: Phone app — reminder buttons "1 h before the delivery" and "1 day before the delivery"; each phone can set up its own buttons (hours or days before the delivery, in a few hours, today or tomorrow at a time).
* Pro: Delivery zones — addresses written with "ul." ("ul. Mokra 3K, Bibice") are now found by the OpenStreetMap backup; "al.", "pl." and "os." are read as Aleja, Plac and Osiedle.

= 1.5.0 =
* Pro: Phone app — SMS sent by the site itself through your own SMSAPI or Twilio account: the button "Send SMS from the site" in the message box, and message templates that go out automatically by e-mail, SMS or both. Daily limit, test SMS and the last SMS on the Phone app page.
* Pro: Phone app — "Remind me to write" on every order (in 1 hour, this evening, tomorrow, the day before the delivery or your own time): a notification on the phone and a card on top of the Orders tab that opens the message box.
* Pro: Phone app — evening reminder (hour of your choice): tomorrow's orders that got no message yet.

= 1.4.1 =
* Pro: Phone app — "Mark as paid" for shops where customers pay directly (cash, transfer): unpaid orders get a badge, one tap marks them paid (with Undo); orders paid on delivery or by transfer count as unpaid until marked or completed.
* Pro: Phone app — Instagram button in the message box: the text is copied and the customer's Instagram chat (or Direct) opens.
* Pro: Phone app — saving answers at once: e-mails go out right after the answer, so nobody waits for the mail server; switching notifications on is faster.

= 1.4.0 =
* Pro: Phone app — the courier's day: "Route of the day" with all deliveries in the order of their time, the whole route in Google Maps with one tap, the order of stops changed with ▲ ▼; marks "On the way" (with a ready SMS to the customer), "Delivered" and "Not there", saved on the order.
* Pro: Phone app — works without internet: the last list of orders opens, marks are kept on the phone and sent by themselves when the internet is back.
* Pro: Phone app — notifications on the phone: new orders, cancelled orders, dates changed by customers and the plan of the day in the morning; each person chooses what they get. The notification carries no customer data (the phone fetches it from your site). On iPhone: add the app to the home screen first.
* Pro: Phone app — statistics for the owner: orders, deliveries and pickups, revenue, average order, cancelled, busiest days of the week, most chosen times and top products, for a week, a month or three months.

= 1.3.0 =
* Two customers can no longer take the last place of a day or time when they order in the very same moment (classic checkout and Checkout block).
* The pickup address is shown at checkout also when pickup is the only way, and in the switch look of the buttons.
* An order waiting for payment keeps its place for 30 minutes (Settings → General, can be changed); paying an old unpaid order checks that the place is still free.
* Pro: Phone app — make a new order on the phone: products or your own lines, delivery or pickup, the delivery price counted at once, day and time, customer, notes, payment and a payment link.
* Pro: Phone app — couriers see only the days around today and complete only deliveries that are on; e-mails go only to the customer of the order; stricter PIN; the personal link is never passed to other sites.
* Pro: photo fields no longer make the checkout page wider in some themes.
* Pro: photo fields — hidden data (place, device) is removed from customers' photos, photos of abandoned carts are deleted.

= 1.2.0 =
* Pro: Phone app — roles for each person (owner, manager, courier) with a tick for every right; couriers don't see prices. Links made before keep what they could do, new rights are ticked by the owner.
* Pro: Phone app — optional PIN before closing days, cancelling an order and deleting an entry; history of changes (who, what, when).
* Pro: Phone app — move an order or own entry to another date and time (free times only, or all of them "anyway"), with or without an e-mail to the customer; change the order status, add notes; edit and delete own entries (with undo).
* Pro: Phone app — close a day, only delivery, only pickup, hours or one time; "No more orders for today" with undo; how full each day is and why it is closed; search by name, phone or number.
* Pro: the automatic message "right after the order" is no longer sent again when an order is moved in the calendar.

= 1.1.25 =
* A polite, easy to hide request for a review after the plugin has handled a few orders (once; "Maybe later" asks again after 30 days).

= 1.1.24 =
* Pro: delivery zones — village addresses whose post office is another village ("Barwałd Średni 276 A, 34-124 Klecza Dolna") are found; "276 A" is read as "276A"; the backup map is also asked when Google doesn't know the address.
* Pro: Phone app — an exact time shows as "14:30" (not as an hour-long window), and each order shows its kind and time ("Exact time · 14:30", "Pickup · 16:30").

= 1.1.22 =
* Pro: Phone app — "Navigate" opens Apple Maps, Google Maps or Waze as an app on the phone (the web page only when the app isn't installed).

= 1.1.21 =
* Pro: Phone app — new tab "Orders": the orders and own entries of every day with all details (phone, address, products, payment, notes), call, navigate, mark as completed.
* Pro: Phone app — send a message from an order: choose one of your texts, then SMS or WhatsApp from your phone (the text and number are ready, you only tap Send) or e-mail from the site. Every message sent is written on the order.
* Pro: Phone app — new tab "Messages": your own texts with words like {name}, {date}, {time}, {address}; each can also go out automatically by e-mail (days before the delivery, right after the order, or days after the delivery).

= 1.1.20 =
* Every delivery kind (time windows, exact time, night) can be switched off for Mon–Sat, Sundays or holidays — e.g. no time windows on Sundays. A day type with every kind off can't be picked for delivery.
* Pro: backup map — when Google doesn't answer (or there is no key), the distance can be measured with the free OpenStreetMap services (optional).
* Pro: a postcode typo no longer hides the address — the map tries the street and town alone.
* Pro: your own message when the delivery price can't be calculated (e.g. "don't pay yet, we'll contact you"), shown at checkout, on the "Order received" page and in the customer's e-mail; can be switched off.

= 1.1.19 =
* Calendar: quick block — stop new orders from now (1, 2, 4 hours, until the end of the day), block one hour or one interval with a click (each kind separately), or a range of hours, for everything, one way, one kind or one point (Pro).
* Pro: points are clearer — each point is a card with its own switches for pickup and delivery, hours and the zone its delivery price counts from; the customer chooses the point first and sees only what it offers. The checkout button, the order and the e-mail always show the same address. The Phone app follows the points.
* Pro: fewer false "check the distance manually" alerts — one more try when the order is saved, the flat number is dropped if the map can't find the address, and an address in the city of a City zone counts as inside when the map doesn't answer.

= 1.1.18 =
* Pro: Phone app — "Switch off", "New link" and "Delete" work again for every link.
* Pro: Phone app — the version is shown at the bottom of the app.

= 1.1.17 =
* Pro: Phone app — a minimum order no longer crosses out the times (the app has no cart).
* Pro: Phone app — optional choice of the starting point (Delivery calendar → Phone app → Starting point): with two or more delivery zones the price counts from the zone you pick, or from the nearest one.

= 1.1.16 =
* Pro: Phone app — the delivery price calculator as an app on the phone (an icon on the home screen), opened with a personal link, no login: address and day → the price of every kind of delivery and the free times, a text for the customer (copy or send), and booking the time in the delivery calendar with the customer's name, phone and an order description. Links with QR codes are made and switched off in Delivery calendar → Phone app.

= 1.1.15 =
* Dayslot e-mails are now WooCommerce e-mails: each one that is switched on is listed in WooCommerce → Settings → Emails (on/off, recipients of the e-mails to you, sending time, preview) and is sent the WooCommerce way, so mail log and SMTP plugins see it too.
* Pro: every Dayslot e-mail can be switched off on its own (E-mails tab → "Send this e-mail"); "Send a test to me" still works. Each e-mail says when it is sent; reminders and the review request have their days and hour right there (the review request hour is new, 10:00 by default).
* After activation the Freemius choice ("Allow & Continue" or "Skip") is shown first, then the setup wizard — before, it was easy to miss. The Freemius screens show the Dayslot logo.
* Pro: two new e-mail designs — "Festive" (warm, with confetti and the delivery date in a pill) and "Night" (dark with a gold date ticket).

= 1.1.14 =
* Multilingual shops (Polylang, WPML): checkout texts follow the page language. Saved texts that are the plugin's defaults (for example "Dostawa", "Data dostawy") show the default of the page language; the shop's own texts (names of the delivery kinds, checkout fields, texts from the Texts tab) can be translated in Languages → Strings translations (Polylang) or WPML → String Translation, group "Dayslot". A language chosen in Settings → Texts applies to the main language only.

= 1.1.13 =
* Changing the date of an order in My Account: the order's own date can be kept with another time (the order no longer takes away its own place), and minimum order values use the order's value, not the current cart.
* Pickup orders say "Change pickup date" and "Your pickup date has been changed".
* "Delivery possible from …" on product pages stays up to date on cached pages, and reads well for today and tomorrow ("Delivery possible from tomorrow").
* The delivery calendar shows, under each day customers can't choose at checkout, why (for example an imported calendar or "Minimum notice").

= 1.1.12 =
* A time exactly "Minimum notice" away can be chosen (with 120 minutes, at 19:00 a delivery at 21:00 is still possible).
* The delivery calendar shows a line on top: can customers choose today at checkout right now, and if not, why (minimum notice, cut-off time, blocked day, limit…). It also warns when the site time zone is UTC.

= 1.1.11 =
* The date calendar opens on the month of the first free day, also after switching between delivery and pickup (for example when today was the last free-looking day of the month but delivery is not possible today).
* Pro: a minimum order for delivery no longer crosses out today's date in the calendar; the delivery kinds show "for orders from …" instead.

= 1.1.10 =
* Works with page cache plugins (LiteSpeed Cache, WP Rocket, W3 Total Cache, WP Super Cache, Breeze, SiteGround Optimizer): the cached pages are purged when you block or unblock a day or change working days, limits, holidays or delivery kinds, and pages with the date picker are not cached.
* Unblocking a day in the delivery calendar also unblocks the time windows blocked on that day. Days with blocked time windows show "N times blocked" with an "Unblock the times" button in the month view.
* Pro: block only delivery or only pickup on a day, with two buttons under each day of the delivery calendar (module "Block delivery or pickup").

= 1.1.9 =
* Pro: in the price calculator, kinds of delivery that need a bigger order show their price with "for orders from …" instead of looking unavailable.

= 1.1.8 =
* After activation the setup wizard opens right away.
* Admin styles load as a normal stylesheet; form controls built in code are filtered before printing; the setup wizard cleans its fields first.
* Custom CSS moved to Dayslot Pro.
* No trial notices across the dashboard.

= 1.1.7 =
* The delivery date line now also shows in side carts (FunnelKit Cart, the mini cart) and under the price in Elementor Pro product templates and block themes.
* The delivery details are also saved as plain custom fields on the order, so the WooCommerce mobile app shows them ("View custom fields"); can be switched off.
* Fixed: the "+ Add delivery kind" and "+ Add field" buttons in the settings did nothing.

= 1.1.6 =
* Pro: delivery price calculator for customers — the [dayslot_delivery_calculator] shortcode on any page (address and day → the price of every delivery option), with its own settings: what it shows, kinds of delivery, width and every text.

= 1.1.5 =
* The 2-hour window card shows its hours too (e.g. 08:00 – 20:00).

= 1.1.4 =
* "Delivery is always free" switch.
* The kinds of delivery that are free for the customer's cart say "free" at checkout.
* Pro: free delivery rules per kind of delivery (own amount or never free), no free delivery on Sundays / holidays, extra charges can stay paid.
* Pro: minimum order for delivery, with its own amount for each kind of delivery and your own message; below the minimum delivery can be hidden completely (pickup only).
* Pro: delivery price by order value (e.g. from 150 the 2-hour window costs 70, from 300 it is free).

= 1.1.3 =
* All global names use the plugin's own prefix (the Freemius function is now dayslot_fs).

= 1.1.2 =
* E-mail texts saved earlier keep working in every version.

= 1.1.1 =
* Pro: the preview and the test of an e-mail show its real button and link (e.g. your review link and button text).

= 1.1.0 =
* Booked times: grey them out, hide them, or show your message with the booked times. An exact time inside a full window is never offered.
* Free delivery from an order value, and an extra charge for small orders.
* "Match my checkout": colours, corners and font taken from the checkout page (FunnelKit, CartFlows, Elementor and others).
* Dates as a drop-down list of free dates (Appearance).
* The cart shows the chosen date, or "Delivery possible from …"; optionally on product pages; shortcode [dayslot_earliest].
* "Add to calendar" (Google, Apple, Outlook) for customers.
* Pro: E-mails tab with six designs for every Dayslot e-mail (or the WooCommerce look), your colour, logo and footer, and for each e-mail its subject, heading, text and what it shows (delivery details, products with photos, prices, "Add to calendar", contact). Preview and a test e-mail.
* Filters in the delivery calendar: delivery / pickup, status, product.
* The selected button of the "Switch" look is highlighted again inside checkout builders.
* Pro: special dates, "As soon as possible" and same-day / next-day prices, several pickup points and branches, Google Calendar live sync, automatic "Completed" status, "your order is ready" and review e-mails, a note when customers change the date.

= 1.0.2 =
* Readme and plugin directory assets.

= 1.0.1 =
* Dates in a sentence always use the right month form (e.g. Polish "25 października 2026"), whatever the site's date format; English stays "October 25, 2026".
* Clearer price breakdown: "4 km × 2,00 zł = 8,00 zł".

= 1.0.0 =
* First release as Dayslot (previously "Delivery & Event Date Calendar"): delivery or pickup, date and time at checkout, price table per day type, limits, holidays, delivery calendar, .ics link, setup wizard, 10 translations.

== Upgrade Notice ==

= 1.4.1 =
Pro: "Mark as paid" and an Instagram button in the phone app; saving in the app is faster.

= 1.4.0 =
Pro: courier's route, notifications on the phone, offline list and statistics in the phone app.

= 1.3.0 =
The last place can't be sold twice; new orders in the phone app (Pro).

= 1.2.0 =
Pro: the phone app manages orders and the calendar; roles and PIN for each person.

= 1.1.25 =
Small admin improvements.

= 1.1.24 =
Pro: village addresses with another post office town are found.

= 1.1.22 =
Pro: the phone app opens the map apps directly.

= 1.1.21 =
Pro: Phone app with the orders of every day and your own messages by SMS, WhatsApp or e-mail.

= 1.1.20 =
Delivery kinds can be switched off on Sundays or holidays; Pro: backup map and your own message when the price can't be calculated.

= 1.1.19 =
Quick block of hours and intervals in the calendar; Pro: clearer points with pickup and delivery switches.

= 1.1.18 =
Pro: phone app link buttons fixed.

= 1.1.17 =
Pro: phone app fixes and a choice of the starting point.

= 1.1.16 =
Pro: the delivery price calculator as a phone app with booking.

= 1.1.15 =
Pro: switch single e-mails off; two new e-mail designs.

= 1.1.14 =
Polylang and WPML: the checkout texts follow the page language.

= 1.1.13 =
Fixes changing the date of an order in My Account (same day, minimum order value) and keeps the product page line up to date.

= 1.1.12 =
A time exactly the minimum notice away can be chosen; the delivery calendar says why today is closed.

= 1.1.11 =
The date calendar opens on the month with the first free day.

= 1.1.10 =
Blocked and unblocked days show up at once on sites with a page cache; unblocking a day frees its time windows too.

= 1.1.9 =
Small improvement to the Pro price calculator.

= 1.1.8 =
The setup wizard opens right after activation; code clean-up for the WordPress.org guidelines.

= 1.1.7 =
Fixes the "+ Add" buttons in the settings; the delivery date line works in side carts and Elementor product templates.

= 1.1.6 =
Pro: delivery price calculator for customers on any page.

= 1.1.5 =
Small fix: the 2-hour window card shows its hours.

= 1.1.4 =
New: "delivery is always free" switch; Pro: flexible free delivery rules, a minimum order for delivery and delivery price by order value.

= 1.1.3 =
Code clean-up for the WordPress.org guidelines.

= 1.1.2 =
Small fix for saved e-mail texts.

= 1.1.1 =
Small fix for the e-mail preview and test e-mails (Pro).

= 1.1.0 =
New: booked-time messages, free delivery from an amount, "Add to calendar", calendar filters, the date in the cart, and "Match my checkout".

= 1.0.2 =
First public release on WordPress.org.

== External services ==

The free version of Dayslot connects to one external service, and only for licensing and optional usage data. Your shop's checkout never contacts any outside service.

= Freemius (licensing, updates, optional opt-in) =

Dayslot uses the [Freemius](https://freemius.com) SDK to handle the optional opt-in, the Pro trial, licenses and Pro updates.

* On the plugin's settings page you may be asked whether to share basic data with Freemius. If you click "Skip", nothing is sent. If you agree, these are sent: your site URL, WordPress and PHP versions, the plugin version, your name and e-mail as an admin, the site language, and (only if you allow it in the opt-in details) the list of plugins and themes.
* When you deactivate the plugin you may be asked for a reason; answering is optional.
* When you open the "Upgrade" page, start the free trial or enter a license key, the plugin talks to Freemius to show the plans, start the trial or check the license.

Freemius [Terms of Service](https://freemius.com/terms/) and [Privacy Policy](https://freemius.com/privacy/).

= "Add to calendar" for customers =

The "Google" link opens Google Calendar in the customer's own browser with the event filled in (date, time, address, order number); your site sends nothing to Google. The ".ics" file is served by your own site. You can switch both off in Settings → Checkout. [Google Terms of Service](https://policies.google.com/terms) and [Google Privacy Policy](https://policies.google.com/privacy).

= Calendar link (.ics) =

The private calendar link is served by your own site. No data is sent anywhere: Google Calendar, Apple Calendar or Outlook fetch the link themselves when you subscribe to it. You can create a new link (and stop the old one) at any time.

= Services used only by Dayslot Pro =

These are not part of the free version and are never called by it:

* **Google Maps Platform** (Geocoding API and Routes API) — only in Pro, only when you enter your own API key and switch on delivery zones. The delivery address (street, postcode, city, country) is sent from your server to Google to find it on the map and measure the road distance; results are cached. [Google Maps Platform Terms](https://cloud.google.com/maps-platform/terms) and [Google Privacy Policy](https://policies.google.com/privacy).
* **OpenStreetMap Nominatim** — only in Pro: in the admin when you look up a city border or an address while setting up a delivery zone (the city or address you type is sent), and, only when you switch on the backup map, when a delivery price is calculated (the delivery address is sent from your server). [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/) and [OSMF Privacy Policy](https://osmfoundation.org/wiki/Privacy_Policy).
* **OSRM routing service (project-osrm.org)** — only in Pro and only when you switch on the backup map: the coordinates of the delivery address and of your zone are sent from your server to measure the road distance. [Terms and privacy](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server).
* **Google Calendar API** — only in Pro, only when you switch on "Google Calendar (live)" and paste your own service account key. For each order with a delivery date your server sends Google the event: order number, customer name and phone, products, delivery address or pickup point, date and time. Cancelled orders are removed. [Google APIs Terms of Service](https://developers.google.com/terms) and [Google Privacy Policy](https://policies.google.com/privacy).
* **Browser push services** (Google Firebase Cloud Messaging, Apple Push Notification service, Mozilla Push Service, Windows Push Notification Services) — only in Pro, only for a person of the phone app who turns on notifications on their phone. Your server then sends an empty wake-up message to the push service of that phone's browser (no order or customer data; the phone fetches the text from your own site). [Google Privacy Policy](https://policies.google.com/privacy), [Apple Privacy Policy](https://www.apple.com/legal/privacy/), [Mozilla Privacy Policy](https://www.mozilla.org/privacy/), [Microsoft Privacy Statement](https://privacy.microsoft.com/privacystatement).
* **OpenStreetMap map tiles** — only in Pro admin screens with a map (delivery zones, cost calculator); your browser loads map images from tile.openstreetmap.org. [Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/).
