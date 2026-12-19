const express = require("express")
const { verifyCertificate } = require("../controllers/learningPublicController")

const router = express.Router()

router.get("/certificates/:token", verifyCertificate)

module.exports = router
