/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: process.env.APP_ORIGIN,
  exclude: ["/invite*", "/rsvp*", "/guestList*", "/admin*", "/api/*", "/login"],
  generateRobotsTxt: true,
};
