const User = require("../models/User")
const jwt = require("jsonwebtoken")
const crypto = require("crypto")

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/"
}

const login = async (req, res) => {
  try {
    const { employeeId, password, remember } = req.body

    const sso = require("../services/sso")
    const grant = req.body.federated === true ? await sso.pending(req) : null
    if (req.body.federated === true && !grant) return res.status(401).json({message:"Restart single sign-on."})
    if (!grant && (
      typeof employeeId !== "string" ||
      typeof password !== "string" ||
      !employeeId.trim() ||
      !password ||
      Buffer.byteLength(password) > 72
    )) {
      return res.status(400).json({
        message: "Invalid login details"
      })
    }

    const user = await User.findOne({
      ...(grant ? {_id:grant.employee} : employeeId.includes("@") ? {email:employeeId.trim().toLowerCase()} : {employeeId: employeeId.trim().toUpperCase()}),
      accountActivated: true,
      isDeleted: { $ne: true }
    }).select("+password +passwordChangedAt +mfaSecret +mfaCounter +mfaRecovery")

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "Invalid Employee ID or Password"
      })
    }

    const isMatch = grant || await user.comparePassword(password)

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid Employee ID or Password"
      })
    }

    const guard = require("../services/secondFactor").loginGuard(user, req.body.code)
    if (!guard) return res.status(401).json({factor:true,message:"Enter a fresh authenticator or recovery code."})
    const maxAge=Number(process.env.PASSWORD_MAX_AGE_DAYS || 0)
    const expired=maxAge>0 && user.passwordChangedAt && Date.now()-user.passwordChangedAt.getTime()>=maxAge*86400000
    if(expired && grant)return res.status(403).json({message:"Sign in with your password to renew it first."})
    if(expired){
      const next=req.body.newPassword
      if(typeof next!=="string" || next.length<12 || Buffer.byteLength(next)>72 || next===password || next!==req.body.confirmation)
        return res.status(403).json({expired:true,message:"Your password has expired. Choose a different password of at least 12 characters and up to 72 bytes."})
      guard.set.password=await require("bcryptjs").hash(next,12)
      guard.set.passwordChangedAt=new Date()
    }
    if(grant && !await sso.consume(req,res,user._id))return res.status(401).json({message:"Restart single sign-on."})
    const sessionId = crypto.randomUUID()

    const token = jwt.sign(
      {
        id: user._id,
        sessionId
      },
      process.env.JWT_SECRET,
      {
        expiresIn: remember === true ? "7d" : "1d"
      }
    )

    const loginUpdate = await User.updateOne(
      { ...guard.filter, _id: user._id, password:user.password, isActive:true, accountActivated:true, isDeleted:{$ne:true} },
      {
        ...(guard.consume && {$pull:{mfaRecovery:guard.consume}}),
        ...(expired && {$unset:{resetPasswordToken:1,resetPasswordExpires:1,mfaPending:1,mfaUntil:1}}),
        $push: {loginHistory: {$each:[new Date()], $slice:-20}},
        $set: {
          ...guard.set,
          lastLogin: new Date(),
          sessionId
        }
      }
    )

    if (!loginUpdate.matchedCount) return res.status(401).json({message:"Sign in again"})
    res.locals.actor = user._id
    res.cookie("token", token, {
      ...cookieOptions,
      ...(remember === true
        ? { maxAge: 7 * 24 * 60 * 60 * 1000 }
        : {})
    })

    res.status(200).json({
      success: true,
      message: "Login Successful",
      user: {
        id: user._id,
        name: user.name,
        employeeId: user.employeeId,
        email: user.email,
        role: user.role
      }
    })

  } catch (error) {
    res.status(500).json({
      message: "Login failed. Please try again."
    })
  }
}

const getProfile = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user
  })
}

const logout = async (req, res) => {
  try {
    await User.updateOne(
      {
        _id: req.user._id,
        sessionId: req.sessionId
      },
      {
        $set: { sessionId: null }
      }
    )

    res.clearCookie("token", cookieOptions)

    res.status(200).json({
      success: true,
      message: "Logout Successful"
    })

  } catch (error) {
    res.status(500).json({
      message: "Logout failed"
    })
  }
}

module.exports = {
  login,
  logout,
  getProfile
}