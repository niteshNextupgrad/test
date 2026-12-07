import Address from "../models/address.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get all user addresses
// @route   GET /api/addresses
// @access  Private
export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.user.id }).sort({ isDefault: -1, createdAt: -1 });
    return sendResponse(res, 200, true, "Addresses fetched successfully", addresses);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get single address
// @route   GET /api/addresses/:id
// @access  Private
export const getAddress = async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return sendResponse(res, 404, false, "Address not found");
    }

    if (address.user.toString() !== req.user.id) {
      return sendResponse(res, 403, false, "Not authorized to view this address");
    }

    return sendResponse(res, 200, true, "Address fetched successfully", address);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Create address
// @route   POST /api/addresses
// @access  Private
export const createAddress = async (req, res) => {
  try {
    const { firstName, lastName, address, city, state, postalCode, country, phone, isDefault } = req.body;

    // If setting as default, unset other defaults
    if (isDefault) {
      await Address.updateMany({ user: req.user.id }, { isDefault: false });
    }

    const newAddress = await Address.create({
      user: req.user.id,
      firstName,
      lastName,
      address,
      city,
      state,
      postalCode,
      country,
      phone,
      isDefault: isDefault || false
    });

    return sendResponse(res, 201, true, "Address created successfully", newAddress);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Update address
// @route   PUT /api/addresses/:id
// @access  Private
export const updateAddress = async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return sendResponse(res, 404, false, "Address not found");
    }

    if (address.user.toString() !== req.user.id) {
      return sendResponse(res, 403, false, "Not authorized to update this address");
    }

    const { firstName, lastName, address: addr, city, state, postalCode, country, phone, isDefault } = req.body;

    address.firstName = firstName || address.firstName;
    address.lastName = lastName || address.lastName;
    address.address = addr || address.address;
    address.city = city || address.city;
    address.state = state || address.state;
    address.postalCode = postalCode || address.postalCode;
    address.country = country || address.country;
    address.phone = phone || address.phone;

    if (isDefault !== undefined && isDefault) {
      await Address.updateMany({ user: req.user.id }, { isDefault: false });
      address.isDefault = true;
    } else if (isDefault !== undefined) {
      address.isDefault = isDefault;
    }

    const updatedAddress = await address.save();
    return sendResponse(res, 200, true, "Address updated successfully", updatedAddress);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Delete address
// @route   DELETE /api/addresses/:id
// @access  Private
export const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return sendResponse(res, 404, false, "Address not found");
    }

    if (address.user.toString() !== req.user.id) {
      return sendResponse(res, 403, false, "Not authorized to delete this address");
    }

    await address.deleteOne();
    return sendResponse(res, 200, true, "Address deleted successfully");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Set default address
// @route   PUT /api/addresses/:id/default
// @access  Private
export const setDefaultAddress = async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return sendResponse(res, 404, false, "Address not found");
    }

    if (address.user.toString() !== req.user.id) {
      return sendResponse(res, 403, false, "Not authorized");
    }

    await Address.updateMany({ user: req.user.id }, { isDefault: false });
    address.isDefault = true;
    await address.save();

    return sendResponse(res, 200, true, "Default address set successfully", address);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
