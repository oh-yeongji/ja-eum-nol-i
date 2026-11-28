import { useEffect, useState, useRef } from "react";
import { socket } from "@/socket/socket";
import CommonHeader from "../CommonHeader/CommonHeader";
import styles from "./NicknameModal.module.css";

interface NicknameModalProps {
  onClose: () => void;
  onConfirm: (nickname: string) => void;
}

const NicknameModal = ({ onClose, onConfirm }: NicknameModalProps) => {
  const [nickname, setNickname] = useState("");
  const [isNicknameAvailable, setIsNicknameAvailable] = useState(false);
  const [isDupChecking, setIsDupChecking] = useState(false);
  const [serverMessage, setServerMessage] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleNicknameCheckResult = (data: {
      available: boolean;
      message: string;
    }) => {
      setIsDupChecking(false);
      setIsNicknameAvailable(data.available);
      setServerMessage(data.message);
    };

    socket.on("nickname-check-result", handleNicknameCheckResult);

    return () => {
      socket.off("nickname-check-result", handleNicknameCheckResult);
    };
  }, []);

  useEffect(() => {
    const handleEscKeyDown = (e: KeyboardEvent) => {
      console.log("esc:", e.key, e.defaultPrevented);
      if (e.key === "Escape") {
        if (isDupChecking) return;
        onClose();
      }
    };
    window.addEventListener("keydown", handleEscKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleEscKeyDown, {
        capture: true,
      });
    };
  }, [onClose, isDupChecking]);

  useEffect(() => {
    if (!isDupChecking) {
      inputRef.current?.focus();
    }
  }, [isDupChecking]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNickname(e.target.value);
    setIsNicknameAvailable(false);
    setServerMessage("");
  };

  const handleDupCheck = () => {
    const trimmed = nickname.trim();
    if (trimmed.length < 2 || trimmed.length > 12) {
      alert("닉네임은 2~12자 를 입력해주세요.");
      return;
    }

    setNickname(trimmed);
    setIsDupChecking(true);
    setIsNicknameAvailable(false);
    setServerMessage("");

    socket.emit("check-nickname", { nickname: trimmed });
  };

  const handleConfirmClick = () => {
    if (isDupChecking || !isNicknameAvailable) {
      alert("닉네임 중복 검사를 먼저 해주십시오.");
      return;
    }
    onConfirm(nickname.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();

    if (e.nativeEvent.isComposing) return;

    if (e.key === "Enter") {
      e.preventDefault();

      if (isDupChecking) return;

      if (!isNicknameAvailable) {
        handleDupCheck();
      } else {
        handleConfirmClick();
      }
    }
  };

  const isConfirmDisabled = isDupChecking || !isNicknameAvailable;

  return (
    <div className={styles.nicknameModalOverlay}>
      <div className={styles.nicknameModalwindow}>
        <CommonHeader title="닉네임 설정" onClose={onClose} />
        <div className={styles.nicknameModalContent}>
          <div className={styles.nicknameInputContainer}>
            <input
              ref={inputRef}
              type="text"
              placeholder="닉네임 입력"
              value={nickname}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              disabled={isDupChecking}
            />
            <button
              type="button"
              className={`${styles.dupCheck} ${!isDupChecking && isNicknameAvailable ? styles.checked : ""}`}
              onClick={handleDupCheck}
              disabled={isDupChecking}
            >
              {isDupChecking ? "중복검사 중..." : "중복검사"}
            </button>
          </div>

          <div className={styles.dupMessage}>
            {isDupChecking && (
              <span className={styles.loadingMessage}>
                중복 검사 중입니다...
              </span>
            )}

            {!isDupChecking && serverMessage && (
              <span
                className={isNicknameAvailable ? styles.available : styles.dup}
              >
                {serverMessage}
              </span>
            )}
          </div>

          <div className={styles.nicknameRule}>
            사용 가능: 한글/영문(대소문자) 2~12자,
            <br />
            띄어쓰기 , 특수문자( - _ * () ~ . \ , ^ / ?)
          </div>

          <div className={styles.btns}>
            <button
              type="button"
              disabled={isConfirmDisabled}
              className={`${styles.confirmBtn} ${isConfirmDisabled ? "disabled" : ""}`}
              onClick={handleConfirmClick}
            >
              설정
            </button>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
            >
              취소
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NicknameModal;
