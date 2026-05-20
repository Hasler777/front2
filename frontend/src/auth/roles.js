export const ROLES = {
  USER: "user",
  SELLER: "seller",
  ADMIN: "admin",
};

export const can = {
  createProduct: (role) => role === ROLES.SELLER || role === ROLES.ADMIN,
  editProduct: (role) => role === ROLES.SELLER || role === ROLES.ADMIN,
  deleteProduct: (role) => role === ROLES.ADMIN,
  manageUsers: (role) => role === ROLES.ADMIN,
};

export const ROLE_LABELS = {
  user: "Пользователь",
  seller: "Продавец",
  admin: "Администратор",
};
