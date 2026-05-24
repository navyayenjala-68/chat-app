const supabase = require("../config/supabase");

/* Save Message */
const saveMessage = async (req, res) => {

  try {

    const {
      sender,
      receiver,
      username,
      text,
      time,
      status,
      image,
    } = req.body;

    const messageSender = sender || username;

    if (!messageSender || !receiver) {
      return res.status(400).json({
        message: "Sender and receiver are required",
      });
    }

    if (req.user?.username && req.user.username !== messageSender) {
      return res.status(403).json({
        message: "You can only send messages as yourself",
      });
    }

    const { data, error } = await supabase
      .from("messages")
      .insert([
        {
          username: messageSender,
          sender: messageSender,
          receiver,
          text,
          time,
          status,
          image,
        },
      ])
      .select();

    if (error) {

      return res.status(500).json({
        message: error.message,
      });

    }

    res.status(201).json(data[0]);

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });

  }

};

/* Get Messages */
const getMessages = async (req, res) => {

  try {

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .order("id", {
        ascending: true,
      });

    if (error) {

      return res.status(500).json({
        message: error.message,
      });

    }

    res.status(200).json(data);

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });

  }

};

module.exports = {
  saveMessage,
  getMessages,
};
