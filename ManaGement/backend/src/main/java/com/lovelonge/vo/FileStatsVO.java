package com.lovelonge.vo;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 文件统计信息视图对象
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "文件统计信息")
public class FileStatsVO {

    @Schema(description = "文件总数")
    private Long totalFiles;

    @Schema(description = "总存储大小(字节)")
    private Long totalSize;

    @Schema(description = "格式化的总存储大小")
    private String totalSizeFormatted;

    @Schema(description = "本地存储文件数")
    private Long localFiles;

    @Schema(description = "Bitiful存储文件数")
    private Long bitifulFiles;

    @Schema(description = "图片文件数")
    private Long imageFiles;

    @Schema(description = "视频文件数")
    private Long videoFiles;

    @Schema(description = "其他文件数")
    private Long otherFiles;
}
