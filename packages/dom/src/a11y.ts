export interface A11yViolation {
  element: Element;
  ruleId: string;
  message: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
}

export const a11yRules = {
  imgHasAlt: (element: Element): A11yViolation | null => {
    if (element.tagName.toLowerCase() !== 'img') return null;
    if (!element.hasAttribute('alt')) {
      return {
        element,
        ruleId: 'image-alt',
        message: 'Image is missing alt attribute.',
        impact: 'critical'
      };
    }
    return null;
  },

  buttonHasName: (element: Element): A11yViolation | null => {
    if (element.tagName.toLowerCase() !== 'button') return null;
    const hasContent = element.textContent?.trim().length;
    const hasLabel = element.hasAttribute('aria-label') || element.hasAttribute('aria-labelledby');

    if (!hasContent && !hasLabel) {
      return {
        element,
        ruleId: 'button-name',
        message: 'Button must have discernible text.',
        impact: 'critical'
      };
    }
    return null;
  },

  inputHasLabel: (element: Element): A11yViolation | null => {
    if (element.tagName.toLowerCase() !== 'input') return null;
    const type = element.getAttribute('type');
    if (type === 'hidden' || type === 'submit' || type === 'button') return null;

    const hasLabel = element.hasAttribute('aria-label') ||
                     element.hasAttribute('aria-labelledby') ||
                     element.closest('label') ||
                     (element.id && element.ownerDocument?.querySelector(`label[for="${element.id}"]`));

    if (!hasLabel) {
      return {
        element,
        ruleId: 'input-label',
        message: 'Form input must have a label.',
        impact: 'serious'
      };
    }
    return null;
  }
};

export const runA11yCheck = (root: Element): A11yViolation[] => {
  const violations: A11yViolation[] = [];
  const allElements = root.querySelectorAll('*');

  allElements.forEach(el => {
    const rules = Object.values(a11yRules);
    rules.forEach(rule => {
      const result = rule(el);
      if (result) {
        violations.push(result);
      }
    });
  });

  return violations;
};
