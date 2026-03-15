import User from '../models/User.js';

const privilegeCheckMiddleware = (options = {}) => {
  const { 
    requiredPrivileges = [], 
    requireAll = false, 
    allowAdmins = true 
  } = options;
  
  return async (req, res, next) => {
    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({ 
        success: false,
        message: 'Authentication required' 
      });
    }
    
    // If user is admin and admins are allowed, skip privilege check
    if (allowAdmins && req.user.role === 'admin') {
      return next();
    }
    
    // If no specific privileges required, allow access
    if (requiredPrivileges.length === 0) {
      return next();
    }
    
    try {
      let hasPrivilege = false;
      
      if (requireAll) {
        // User must have ALL required privileges
        hasPrivilege = true;
        for (const privilege of requiredPrivileges) {
          if (!(await User.hasPrivilege(req.user.id, privilege))) {
            hasPrivilege = false;
            break;
          }
        }
      } else {
        // User must have ANY of the required privileges
        for (const privilege of requiredPrivileges) {
          if (await User.hasPrivilege(req.user.id, privilege)) {
            hasPrivilege = true;
            break;
          }
        }
      }
      
      if (!hasPrivilege) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient privileges'
        });
      }
      
      next();
    } catch (error) {
      console.error('Privilege Check Error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during privilege check'
      });
    }
  };
};

export default privilegeCheckMiddleware;