const Badge = ({ badge, badge_type }) => {
  if (!badge) return null;

  const styles = {
    discount : "bg-green-500 text-white",
    gift     : "bg-purple-500 text-white",
    offer    : "bg-orange-500 text-white",
    default  : "bg-blue-500 text-white",
  };

  const style = styles[badge_type] || styles.default;

  return (
    <span className={`text-xs font-bold px-2 py-1 rounded-full ${style}`}>
      {badge}
    </span>
  );
};

export default Badge;