Add-Type -AssemblyName System.Drawing

function Optimize-Image {
    param(
        [string]$Path,
        [int]$MaxWidth = 1920,
        [long]$Quality = 80
    )

    if (-not (Test-Path $Path)) { return }

    $tempFile = [System.IO.Path]::GetTempFileName() + ".jpg"

    try {
        $img = [System.Drawing.Image]::FromFile($Path)
        $origW = $img.Width
        $origH = $img.Height
        $newW = $origW
        $newH = $origH

        if ($origW -gt $MaxWidth) {
            $newW = $MaxWidth
            $newH = [int]($origH * ($MaxWidth / $origW))
        }

        $newImg = [System.Drawing.Bitmap]::new($newW, $newH)
        $g = [System.Drawing.Graphics]::FromImage($newImg)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $g.DrawImage($img, 0, 0, $newW, $newH)
        $g.Dispose()
        $img.Dispose()

        $encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
        $encoderParams = [System.Drawing.Imaging.EncoderParameters]::new(1)
        $encoderParams.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, $Quality)

        $newImg.Save($tempFile, $encoder, $encoderParams)
        $newImg.Dispose()

        $origSize = (Get-Item $Path).Length
        $newSize = (Get-Item $tempFile).Length

        Move-Item -Path $tempFile -Destination $Path -Force
        $savings = [math]::Round((1 - ($newSize / $origSize)) * 100, 1)
        Write-Host "✅ $($Path | Split-Path -Leaf): $origSize bytes -> $newSize bytes ($savings% smaller)"
    }
    catch {
        Write-Warning "Failed to optimize $Path : $_"
        if (Test-Path $tempFile) { Remove-Item $tempFile -Force }
    }
}

$photos = @(
    "public/login-campus-bg.jpg",
    "public/photos/login-campus-bg.jpg",
    "public/photos/home-hero-welcome.jpg",
    "public/photos/home-hero-health.jpg",
    "public/photos/home-hero-ict.jpg",
    "public/photos/home-hero-hospitality.jpg",
    "public/photos/home-hero-graduation.jpg",
    "public/photos/page-banner-about.jpg",
    "public/photos/page-banner-admissions.jpg",
    "public/photos/page-banner-fees.jpg",
    "public/photos/page-banner-contact.jpg",
    "public/photos/facility-health-sciences.jpg",
    "public/photos/facility-ict-lab.jpg",
    "public/photos/facility-hospitality.jpg",
    "public/photos/banner-newsletter-gazette.jpg"
)

foreach ($p in $photos) {
    if ($p -match "facility" -or $p -match "gazette") {
        Optimize-Image -Path $p -MaxWidth 1400 -Quality 80
    } else {
        Optimize-Image -Path $p -MaxWidth 1920 -Quality 80
    }
}
