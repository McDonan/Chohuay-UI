export function saveAuth(token, role, name) {
  localStorage.setItem('token', token)
  localStorage.setItem('role', role)
  localStorage.setItem('name', name)
}

export function getRole() {
  return localStorage.getItem('role')
}

export function getName() {
  return localStorage.getItem('name')
}

export function isOwner() {
  return localStorage.getItem('role') === 'owner'
}

export function isLoggedIn() {
  return !!localStorage.getItem('token')
}

export function logout() {
  localStorage.clear()
  window.location.href = '/login'
}
