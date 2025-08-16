const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Post = require("./models/Post");
const User = require("./models/User");
const methodOverride = require("method-override");
const session = require("express-session");
const passport = require("passport");
const LocalStrategy = require("passport-local");

const MONGO_URL = "mongodb://127.0.0.1:27017/blogspot";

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
app.get("/new", (req, res) => {
  res.render("new.ejs");
});

app.post("/posts", async (req, res) => {
  const { title, content } = req.body; // from form
  const newPost = new Post({ title, content });
  await newPost.save();
  res.redirect("/posts"); // go to all posts page
});

//Display route
app.get("/posts", async (req, res) => {
  const posts = await Post.find();
  res.render("index.ejs", { posts });
});

//edit form
app.get("/posts/:id/edit", async (req, res) => {
  let { id } = req.params;
  let post = await Post.findById(id);
  res.render("edit.ejs", { post });
});

//update route
app.put("/posts/:id", async (req, res) => {
  let { id } = req.params;
  let { title, content } = req.body;
  await Post.findByIdAndUpdate(id, { title, content });
  res.redirect("/posts");
});

//Delete route
app.delete("/posts/:id", async (req, res) => {
  let { id } = req.params;
  await Post.findByIdAndDelete(id);
  res.redirect("/posts");
});

app.listen(8080, () => {
  console.log("Server is listening to port 8080");
});
