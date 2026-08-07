import cv2
import numpy as np
from typing import Dict, List, Tuple, Optional

class FrameDrawer:
    @staticmethod
    def draw_annotations(
        frame: np.ndarray,
        tracks: List[dict],
        track_history: Dict[int, List[Tuple[float, float]]],
        line_p1: Optional[Tuple[float, float]],
        line_p2: Optional[Tuple[float, float]],
        in_count: int,
        out_count: int
    ) -> np.ndarray:
        annotated = frame.copy()
        h, w = annotated.shape[:2]

        # 1. 繪製基準線與方向箭頭
        if line_p1 and line_p2:
            p1 = (int(line_p1[0]), int(line_p1[1]))
            p2 = (int(line_p2[0]), int(line_p2[1]))
            
            # 基準線 (亮綠/藍)
            cv2.line(annotated, p1, p2, (0, 255, 255), 3, cv2.LINE_AA)
            cv2.circle(annotated, p1, 6, (0, 200, 255), -1)
            cv2.circle(annotated, p2, 6, (0, 200, 255), -1)
            
            # 繪製垂直法向量箭頭 (A->B 左側至右側為 IN)
            dx = p2[0] - p1[0]
            dy = p2[1] - p1[1]
            length = np.hypot(dx, dy)
            if length > 0:
                # 垂直單位法向量
                nx = -dy / length
                ny = dx / length
                mid_x = (p1[0] + p2[0]) // 2
                mid_y = (p1[1] + p2[1]) // 2
                
                arrow_len = 45
                arrow_end = (int(mid_x + nx * arrow_len), int(mid_y + ny * arrow_len))
                cv2.arrowedLine(annotated, (mid_x, mid_y), arrow_end, (0, 255, 0), 3, tipLength=0.3)
                
                # 文字位置沿法向量外擴 15px
                text_pos = (int(arrow_end[0] + nx * 15 - 10), int(arrow_end[1] + ny * 15 + 5))
                # 繪製黑色輪廓避免文字與背景/線段相黏
                cv2.putText(annotated, "IN", text_pos, cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 4, cv2.LINE_AA)
                cv2.putText(annotated, "IN", text_pos, cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2, cv2.LINE_AA)

        # 2. 繪製人員追蹤框與軌跡
        for t in tracks:
            track_id = t["track_id"]
            x1, y1, x2, y2 = map(int, t["bbox"])
            
            # 追蹤框
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (255, 128, 0), 2)
            cv2.putText(annotated, f"ID #{track_id}", (x1, max(y1 - 8, 15)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 128, 0), 2, cv2.LINE_AA)
            
            # 軌跡線
            if track_id in track_history:
                history = track_history[track_id]
                for i in range(1, len(history)):
                    pt1 = (int(history[i - 1][0]), int(history[i - 1][1]))
                    pt2 = (int(history[i][0]), int(history[i][1]))
                    cv2.line(annotated, pt1, pt2, (255, 200, 0), 2, cv2.LINE_AA)

        # 3. 角落 OSD 統計資訊背板
        osd_w, osd_h = 240, 110
        sub_img = annotated[10:10+osd_h, 10:10+osd_w]
        black_rect = np.zeros(sub_img.shape, dtype=np.uint8)
        res = cv2.addWeighted(sub_img, 0.3, black_rect, 0.7, 1.0)
        annotated[10:10+osd_h, 10:10+osd_w] = res
        
        cv2.rectangle(annotated, (10, 10), (10+osd_w, 10+osd_h), (0, 255, 255), 1)
        present = max(in_count - out_count, 0)
        cv2.putText(annotated, f"IN:  {in_count}", (25, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        cv2.putText(annotated, f"OUT: {out_count}", (25, 70), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 128, 255), 2)
        cv2.putText(annotated, f"PRESENT: {present}", (25, 100), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

        return annotated
