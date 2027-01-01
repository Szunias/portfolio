import AVFoundation
// enc out.mp4 audio.wav bitrate part...
let a=CommandLine.arguments; let out=URL(fileURLWithPath:a[1]); try? FileManager.default.removeItem(at:out)
let sem=DispatchSemaphore(value:0)
Task{ do{
 let w=try AVAssetWriter(outputURL:out,fileType:.mp4); w.shouldOptimizeForNetworkUse=true
 let v=AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:1920,AVVideoHeightKey:1080,AVVideoColorPropertiesKey:[AVVideoColorPrimariesKey:AVVideoColorPrimaries_ITU_R_709_2,AVVideoTransferFunctionKey:AVVideoTransferFunction_ITU_R_709_2,AVVideoYCbCrMatrixKey:AVVideoYCbCrMatrix_ITU_R_709_2],AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:Int(a[3])!,AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel,AVVideoMaxKeyFrameIntervalKey:180,AVVideoAllowFrameReorderingKey:true,AVVideoH264EntropyModeKey:AVVideoH264EntropyModeCABAC,AVVideoExpectedSourceFrameRateKey:60]])
 let u=AVAssetWriterInput(mediaType:.audio,outputSettings:[AVFormatIDKey:kAudioFormatMPEG4AAC,AVSampleRateKey:48000,AVNumberOfChannelsKey:2,AVEncoderBitRateKey:256000])
 v.expectsMediaDataInRealTime=false; u.expectsMediaDataInRealTime=false; let ad=AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:v,sourcePixelBufferAttributes:nil); w.add(v); w.add(u); w.startWriting(); w.startSession(atSourceTime:.zero)
 let aa=AVURLAsset(url:URL(fileURLWithPath:a[2])); let ar=try AVAssetReader(asset:aa); let at=try await aa.loadTracks(withMediaType:.audio)[0]; let ao=AVAssetReaderTrackOutput(track:at,outputSettings:[AVFormatIDKey:kAudioFormatLinearPCM]); ar.add(ao); ar.startReading()
 let g=DispatchGroup(); g.enter(); u.requestMediaDataWhenReady(on:DispatchQueue(label:"a")){ while u.isReadyForMoreMediaData{ if let s=ao.copyNextSampleBuffer(){u.append(s)}else{u.markAsFinished();g.leave();return} } }
 var n=0
 for f in a[4...]{ let s=AVURLAsset(url:URL(fileURLWithPath:f)); let r=try AVAssetReader(asset:s); let t=try await s.loadTracks(withMediaType:.video)[0]; let o=AVAssetReaderTrackOutput(track:t,outputSettings:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange]); r.add(o); r.startReading()
  while let b=o.copyNextSampleBuffer(){ guard let p=CMSampleBufferGetImageBuffer(b) else{continue}; while !v.isReadyForMoreMediaData{usleep(1500)}; if !ad.append(p,withPresentationTime:CMTime(value:CMTimeValue(n),timescale:60)){print("append",w.error as Any)}; n+=1 }
  if r.status != .completed {print("read",f,r.error as Any)} }
 v.markAsFinished(); g.wait(); await w.finishWriting(); print("frames",n,w.status.rawValue,w.error as Any) }catch{print("blad",error)}; sem.signal() }
sem.wait()
