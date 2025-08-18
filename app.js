const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Post = require("./models/Post");
const User = require("./models/User");
const methodOverride = require("method-override");
const session = require("express-session");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const { isLoggedIn, isAuthor } = require("./middleware/authMiddleware");
const path = require("path");
const ejsMate = require("ejs-mate");
const flash = require("connect-flash");

const MONGO_URL = "mongodb://127.0.0.1:27017/blogspot";

app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", __dirname + "/views");

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));

main()
  .then(() => {
    console.log("connected to db");
  })
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect(MONGO_URL);
}

// ---------- SESSION SETUP ----------
app.use(
  session({
    secret: "mysupersecret",
    resave: false,
    saveUninitialized: true,
  })
);

// ---------- PASSPORT SETUP ----------
app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use(flash());

app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currentUser = req.user;
  next();
});

// Middleware to access user in all views
app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  next();
});

//Home route
app.get("/", (req, res) => {
  res.redirect("/posts");
});

// New Post route
app.get("/new", isLoggedIn, (req, res) => {
  res.render("new.ejs");
});

app.post("/posts", isLoggedIn, async (req, res) => {
  const { title, content } = req.body; // from form
  const newPost = new Post({ title, content, author: req.user._id });
  await newPost.save();
  req.flash("success", "Post created successfully!");
  res.redirect("/posts"); // go to all posts page
});

//Display route
app.get("/posts", async (req, res) => {
  const posts = await Post.find();
  res.render("index.ejs", { posts });
});

//edit form
app.get("/posts/:id/edit", isLoggedIn, isAuthor, async (req, res) => {
  let { id } = req.params;
  let post = await Post.findById(id);
  res.render("edit.ejs", { post });
});

//update route
app.put("/posts/:id", isLoggedIn, isAuthor, async (req, res) => {
  let { id } = req.params;
  let { title, content } = req.body;
  await Post.findByIdAndUpdate(id, { title, content });
  req.flash("success", "Post updated successfully!");
  res.redirect("/posts");
});

//Delete route
app.delete("/posts/:id", isLoggedIn, isAuthor, async (req, res) => {
  let { id } = req.params;
  await Post.findByIdAndDelete(id);
  req.flash("success", "Post deleted successfully!");
  res.redirect("/posts");
});

//AUTHENTICATION

//Register
app.get("/register", (req, res) => {
  res.render("register.ejs");
});

app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = new User({ username });
    const registered = await User.register(user, password);
    req.login(registered, (err) => {
      if (err) return res.redirect("/login");
      req.flash("success", "Welcome to BlogSpot!");
      res.redirect("/posts");
    });
  } catch (e) {
    // req.flash("error", e.message);
    // res.send(e.message);
    if (e.name === "UserExistsError") {
      req.flash("error", "Username already taken, please choose another one.");
    } else {
      req.flash("error", e.message);
    }
    res.redirect("/register");
  }
});

// login
app.get("/login", (req, res) => {
  res.render("login.ejs");
});

app.post(
  "/login",
  passport.authenticate("local", {
    failureRedirect: "/login",
    failureFlash: "Invalid username or password!",
  }),
  (req, res) => {
    req.flash("success", "Welcome back!");
    res.redirect("/posts");
  }
);

// logout
app.get("/logout", (req, res, next) => {
  req.logout(function (err) {
    if (err) return next(err);
    req.flash("success", "You have logged out successfully.");
    res.redirect("/login");
  });
});

app.listen(8080, () => {
  console.log("Server is listening to port 8080");
});
