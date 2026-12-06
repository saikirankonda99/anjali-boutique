// The shop's own contact details, as the owner gave them. One place to change them.
export const SHOP = {
  name: "Anjali Boutique",
  addressLines: [
    "Flat 201, Sri Krishna's Brundavanam",
    "Plot No. 1289 & 1290, Road No. 29",
    "Hyderabad, Telangana 500081",
  ],
  street: "Flat 201, Sri Krishna's Brundavanam, Plot No. 1289 & 1290, Road No. 29",
  city: "Hyderabad",
  state: "Telangana",
  pincode: "500081",
  country: "IN",
  phoneDisplay: "+91 81258 99287",
  phoneLink: "+918125899287",
  // The same number is on WhatsApp.
  whatsapp: "918125899287",
  email: "anjaliboutique.shop@gmail.com",
  hours: [
    { days: "Monday to Saturday", time: "9:00 am to 8:30 pm" },
    { days: "Sunday", time: "10:30 am to 7:00 pm" },
  ],
} as const;

// Opens Google Maps searching for the shop's address.
export const SHOP_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${SHOP.name}, ${SHOP.street}, ${SHOP.city}, ${SHOP.state} ${SHOP.pincode}`,
)}`;

// Opens a WhatsApp chat with the shop, with a first line ready to send.
export const SHOP_WHATSAPP_LINK = `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(
  "Hello Anjali Boutique, ",
)}`;
