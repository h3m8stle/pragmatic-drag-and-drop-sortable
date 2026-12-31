import { people, type PersonId } from "@examples/shared/data/people";

export const PersonAvatar = ({
  person,
  className = "",
}: {
  person: PersonId;
  className?: string;
}) => {
  const { name, initials, color } = people[person];
  return (
    <span className={`avatar ${className}`} style={{ background: color }} title={name}>
      {initials}
    </span>
  );
};
