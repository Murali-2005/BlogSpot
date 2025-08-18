const Post = require("../models/Post");

module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.redirect("/login"); // redirect to login if not logged in
  }
  next(); // move to the next function (like controller/route)
};

module.exports.isAuthor = async (req, res, next) => {
  const { id } = req.params;
  const post = await Post.findById(id);
  console.log(post);
  if (!post.author.equals(req.user._id)) {
    req.flash("error", "You are not the owner of this post");
    return res.redirect("/posts");
  }
  next();
};
