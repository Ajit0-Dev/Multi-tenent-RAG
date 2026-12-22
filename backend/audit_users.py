
from database import get_db
from models import Conversation, User, Agent

def audit_users():
    db = next(get_db())
    try:
        latest = db.query(Conversation).order_by(Conversation.updated_at.desc()).first()
        latest_user_id = latest.user_id if latest else "None"
        users = [(u.id, u.email) for u in db.query(User).all()]
        
        print(f"Latest Active User ID: {latest_user_id}")
        print(f"All Users: {users}")
        
        # Also let's re-assign agents 9 and 10 to the latest active user if they exist
        if latest_user_id != "None":
            for aid in [9, 10]:
                agent = db.query(Agent).get(aid)
                if agent:
                    agent.created_by = latest_user_id
                    print(f"Reassigned Agent {aid} ({agent.name}) to User {latest_user_id}")
            db.commit()
    finally:
        db.close()

if __name__ == "__main__":
    audit_users()
