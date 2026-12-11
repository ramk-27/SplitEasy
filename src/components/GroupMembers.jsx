
import React, { useState } from "react";

function GroupMembers({ members, setMembers }) {
  const [newMember, setNewMember] = useState("");
  const [error, setError] = useState("");

  const avatarColors = [
    "avatar-green",
    "avatar-blue",
    "avatar-purple",
    "avatar-orange",
    "avatar-pink",
    "avatar-cyan"
  ];

  function addMember() {
    const name = newMember.trim();

    if (!name) {
      setError("Please enter a member name.");
      return;
    }

    const alreadyExists = members.some(
      member => member.toLowerCase() === name.toLowerCase()
    );

    if (alreadyExists) {
      setError("This member already exists.");
      return;
    }

    setMembers(prevMembers => [...prevMembers, name]);
    setNewMember("");
    setError("");
  }

  function removeMember(name) {
    setMembers(prevMembers =>
      prevMembers.filter(member => member !== name)
    );
  }

  return (
    <section className="members-section">

      <div className="members-header">
        <div>
          <h2>Group Members ({members.length})</h2>
          <p className="members-subtitle">
            Manage people in your expense group
          </p>
        </div>

        <span className="members-count">
          {members.length} Members
        </span>
      </div>

      <div className="add-member">

        <input
          type="text"
          placeholder="Enter member name"
          value={newMember}
          onChange={(e) => {
            setNewMember(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") addMember();
          }}
        />

        <button onClick={addMember} type="button">
          + Add Member
        </button>

      </div>

      {error && (
        <p className="error-message">{error}</p>
      )}

      <div className="members-list">

        {members.map((member, index) => (
          <div className="member-card" key={member}>

            <div
              className={`avatar ${
                avatarColors[index % avatarColors.length]
              }`}
            >
              {member.charAt(0).toUpperCase()}
            </div>

            <div className="member-info">
              <strong>{member}</strong>
              <span>Group Member</span>
            </div>

            <button
              className="remove-btn"
              onClick={() => removeMember(member)}
              aria-label={`Remove ${member}`}
              title={`Remove ${member}`}
              type="button"
            >
              ×
            </button>

          </div>
        ))}

      </div>

    </section>
  );
}

export default GroupMembers;
