import React from 'react';
export function Icon({ name }) {
  return <svg className="icon" aria-hidden="true"><use href={`assets/img/icons.svg#${name}`} /></svg>;
}
