module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.redirect("/login"); // redirect to login if not logged in
  }
  next(); // move to the next function (like controller/route)
};
